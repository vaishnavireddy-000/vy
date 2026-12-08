import {
  Injectable,
  ConflictException,
  NotFoundException,
  ForbiddenException,
  UnprocessableEntityException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { SlotLockService } from '../../common/locks/slot-lock.service';
import { NotificationQueueService } from '../notifications/queue.service';
import { AuditService } from '../audit/audit.service';
import {
  BookAppointmentDto,
  RescheduleAppointmentDto,
  CancelAppointmentDto,
  UpdateStatusDto,
  QueryAppointmentDto,
} from './dto/appointments.dto';

@Injectable()
export class AppointmentsService {
  private readonly cutoffHours = parseInt(process.env.APPOINTMENT_CANCEL_CUTOFF_HOURS || '2', 10);

  constructor(
    private readonly prisma: PrismaService,
    private readonly slotLockService: SlotLockService,
    private readonly notificationService: NotificationQueueService,
    private readonly auditService: AuditService,
  ) {}

  /**
   * Concurrency-safe slot booking with Redis Mutex + Database Transaction
   */
  async bookAppointment(userId: string, dto: BookAppointmentDto) {
    const patient = await this.prisma.patient.findUnique({ where: { userId } });
    if (!patient) {
      throw new NotFoundException({
        code: 'PATIENT_NOT_FOUND',
        message: 'Patient profile required to book an appointment',
      });
    }

    const doctor = await this.prisma.doctor.findUnique({
      where: { id: dto.doctorId },
      include: { user: true },
    });
    if (!doctor) {
      throw new NotFoundException({ code: 'DOCTOR_NOT_FOUND', message: 'Doctor not found' });
    }

    const startAt = new Date(dto.startAt);
    if (isNaN(startAt.getTime()) || startAt.getTime() <= Date.now()) {
      throw new BadRequestException({
        code: 'INVALID_SLOT_TIME',
        message: 'Appointment slot must be a valid future date and time',
      });
    }

    const startAtIso = startAt.toISOString();

    // 1. Acquire Redis distributed slot lock (Tier 1 Concurrency Control)
    const lockToken = await this.slotLockService.acquireLock(dto.doctorId, startAtIso);
    if (!lockToken) {
      throw new ConflictException({
        code: 'SLOT_LOCKED',
        message: 'This consultation slot is currently being booked by another patient. Please select another slot.',
      });
    }

    try {
      // 2. Atomic Database Transaction (Tier 2 & 3 Concurrency Control)
      const appointment = await this.prisma.$transaction(async (tx) => {
        // Check for active overlapping appointment
        const conflicting = await tx.appointment.findFirst({
          where: {
            doctorId: dto.doctorId,
            startAt,
            status: { not: 'CANCELLED' },
          },
        });

        if (conflicting) {
          throw new ConflictException({
            code: 'SLOT_ALREADY_BOOKED',
            message: 'This slot is already reserved. Please choose another slot.',
          });
        }

        const endAt = new Date(startAt.getTime() + 30 * 60 * 1000); // 30-min consultation slot

        const newAppt = await tx.appointment.create({
          data: {
            patientId: patient.id,
            doctorId: doctor.id,
            startAt,
            endAt,
            status: 'BOOKED',
            reason: dto.reason || null,
          },
          include: {
            doctor: { select: { id: true, name: true, specialization: true, fee: true } },
            patient: { select: { id: true, name: true } },
          },
        });

        return newAppt;
      });

      // 3. Queue BullMQ notifications and reminders
      await this.notificationService.scheduleAppointmentReminders(
        appointment.id,
        userId,
        doctor.name,
        startAt,
      );

      // 4. Audit Log
      await this.auditService.log({
        actorId: userId,
        action: 'APPOINTMENT_BOOKED',
        entity: 'Appointment',
        entityId: appointment.id,
        metadata: { doctorId: doctor.id, startAt: startAtIso },
      });

      return appointment;
    } finally {
      // 5. Release distributed slot lock
      await this.slotLockService.releaseLock(dto.doctorId, startAtIso, lockToken);
    }
  }

  /**
   * Reschedule an appointment atomically with cutoff SLA validation
   */
  async rescheduleAppointment(
    userId: string,
    userRole: string,
    appointmentId: string,
    dto: RescheduleAppointmentDto,
  ) {
    const appointment = await this.prisma.appointment.findUnique({
      where: { id: appointmentId },
      include: { patient: true, doctor: true },
    });

    if (!appointment) {
      throw new NotFoundException({ code: 'APPOINTMENT_NOT_FOUND', message: 'Appointment not found' });
    }

    // Authorization check
    if (userRole === 'PATIENT' && appointment.patient.userId !== userId) {
      throw new ForbiddenException({ code: 'FORBIDDEN', message: 'Not authorized to reschedule this appointment' });
    }
    if (userRole === 'DOCTOR' && appointment.doctor.userId !== userId) {
      throw new ForbiddenException({ code: 'FORBIDDEN', message: 'Not authorized to reschedule this appointment' });
    }

    // Terminal state check
    if (['COMPLETED', 'CANCELLED', 'NO_SHOW'].includes(appointment.status)) {
      throw new UnprocessableEntityException({
        code: 'INVALID_STATUS',
        message: `Cannot reschedule an appointment in status '${appointment.status}'`,
      });
    }

    // Cutoff window validation for patients
    if (userRole === 'PATIENT') {
      const now = Date.now();
      const diffHours = (appointment.startAt.getTime() - now) / (1000 * 60 * 60);
      if (diffHours < this.cutoffHours) {
        throw new UnprocessableEntityException({
          code: 'CUTOFF_PASSED',
          message: `Rescheduling is permitted only up to ${this.cutoffHours} hours prior to the appointment.`,
        });
      }
    }

    const newStartAt = new Date(dto.newStartAt);
    if (isNaN(newStartAt.getTime()) || newStartAt.getTime() <= Date.now()) {
      throw new BadRequestException({
        code: 'INVALID_SLOT_TIME',
        message: 'New appointment slot must be in the future',
      });
    }

    const newStartIso = newStartAt.toISOString();

    // Acquire lock on new slot
    const lockToken = await this.slotLockService.acquireLock(appointment.doctorId, newStartIso);
    if (!lockToken) {
      throw new ConflictException({
        code: 'SLOT_LOCKED',
        message: 'The requested new slot is currently being reserved by another patient.',
      });
    }

    try {
      const updated = await this.prisma.$transaction(async (tx) => {
        // Verify new slot is free
        const conflict = await tx.appointment.findFirst({
          where: {
            doctorId: appointment.doctorId,
            startAt: newStartAt,
            status: { not: 'CANCELLED' },
            id: { not: appointment.id },
          },
        });

        if (conflict) {
          throw new ConflictException({
            code: 'SLOT_ALREADY_BOOKED',
            message: 'The requested new slot is already booked.',
          });
        }

        const newEndAt = new Date(newStartAt.getTime() + 30 * 60 * 1000);

        return tx.appointment.update({
          where: { id: appointment.id },
          data: {
            startAt: newStartAt,
            endAt: newEndAt,
            status: 'RESCHEDULED',
            reason: dto.reason ? `${appointment.reason || ''} [Rescheduled: ${dto.reason}]` : appointment.reason,
          },
          include: { doctor: true, patient: true },
        });
      });

      // Update reminders
      await this.notificationService.cancelAppointmentReminders(appointment.id);
      await this.notificationService.scheduleAppointmentReminders(
        appointment.id,
        appointment.patient.userId,
        appointment.doctor.name,
        newStartAt,
      );

      await this.auditService.log({
        actorId: userId,
        action: 'APPOINTMENT_RESCHEDULED',
        entity: 'Appointment',
        entityId: appointment.id,
        metadata: { oldStart: appointment.startAt, newStart: newStartIso },
      });

      return updated;
    } finally {
      await this.slotLockService.releaseLock(appointment.doctorId, newStartIso, lockToken);
    }
  }

  /**
   * Cancel appointment with cutoff SLA validation; automatically frees the slot
   */
  async cancelAppointment(
    userId: string,
    userRole: string,
    appointmentId: string,
    dto: CancelAppointmentDto,
  ) {
    const appointment = await this.prisma.appointment.findUnique({
      where: { id: appointmentId },
      include: { patient: true, doctor: true },
    });

    if (!appointment) {
      throw new NotFoundException({ code: 'APPOINTMENT_NOT_FOUND', message: 'Appointment not found' });
    }

    // Role ownership check
    if (userRole === 'PATIENT' && appointment.patient.userId !== userId) {
      throw new ForbiddenException({ code: 'FORBIDDEN', message: 'Not authorized to cancel this appointment' });
    }
    if (userRole === 'DOCTOR' && appointment.doctor.userId !== userId) {
      throw new ForbiddenException({ code: 'FORBIDDEN', message: 'Not authorized to cancel this appointment' });
    }

    // State machine check
    if (['COMPLETED', 'CANCELLED', 'NO_SHOW'].includes(appointment.status)) {
      throw new UnprocessableEntityException({
        code: 'INVALID_STATUS',
        message: `Appointment is already in terminal state '${appointment.status}'`,
      });
    }

    // Cutoff window validation for patients
    if (userRole === 'PATIENT') {
      const now = Date.now();
      const diffHours = (appointment.startAt.getTime() - now) / (1000 * 60 * 60);
      if (diffHours < this.cutoffHours) {
        throw new UnprocessableEntityException({
          code: 'CUTOFF_PASSED',
          message: `Cancellations are allowed only up to ${this.cutoffHours} hours before the appointment.`,
        });
      }
    }

    const cancelled = await this.prisma.appointment.update({
      where: { id: appointment.id },
      data: {
        status: 'CANCELLED',
        cancelledBy: userRole,
        cancelReason: dto.reason,
      },
      include: { doctor: true, patient: true },
    });

    // Cancel pending BullMQ reminder jobs
    await this.notificationService.cancelAppointmentReminders(appointment.id);

    // Send cancellation alert
    await this.notificationService.dispatchNotification({
      appointmentId: appointment.id,
      userId: appointment.patient.userId,
      type: 'CANCELLED',
      channel: 'EMAIL',
      message: `Your appointment with Dr. ${appointment.doctor.name} on ${appointment.startAt.toUTCString()} has been cancelled.`,
      scheduledFor: new Date().toISOString(),
    });

    await this.auditService.log({
      actorId: userId,
      action: 'APPOINTMENT_CANCELLED',
      entity: 'Appointment',
      entityId: appointment.id,
      metadata: { reason: dto.reason, cancelledBy: userRole },
    });

    return cancelled;
  }

  /**
   * Status transition state machine validation
   */
  async updateStatus(
    userId: string,
    userRole: string,
    appointmentId: string,
    dto: UpdateStatusDto,
  ) {
    const appointment = await this.prisma.appointment.findUnique({
      where: { id: appointmentId },
      include: { doctor: true },
    });

    if (!appointment) {
      throw new NotFoundException({ code: 'APPOINTMENT_NOT_FOUND', message: 'Appointment not found' });
    }

    if (userRole === 'DOCTOR' && appointment.doctor.userId !== userId) {
      throw new ForbiddenException({ code: 'FORBIDDEN', message: 'Only the assigned doctor can update status' });
    }

    // Validate state machine transitions
    const validTransitions: Record<string, string[]> = {
      BOOKED: ['CONFIRMED', 'CANCELLED'],
      RESCHEDULED: ['CONFIRMED', 'CANCELLED'],
      CONFIRMED: ['COMPLETED', 'NO_SHOW', 'CANCELLED'],
      COMPLETED: [],
      CANCELLED: [],
      NO_SHOW: [],
    };

    const allowed = validTransitions[appointment.status] || [];
    if (!allowed.includes(dto.status)) {
      throw new UnprocessableEntityException({
        code: 'INVALID_STATUS_TRANSITION',
        message: `Cannot transition appointment from '${appointment.status}' to '${dto.status}'. Allowed: [${allowed.join(', ')}]`,
      });
    }

    const updated = await this.prisma.appointment.update({
      where: { id: appointmentId },
      data: { status: dto.status },
      include: { doctor: true, patient: true },
    });

    await this.auditService.log({
      actorId: userId,
      action: `APPOINTMENT_STATUS_${dto.status}`,
      entity: 'Appointment',
      entityId: appointment.id,
      metadata: { from: appointment.status, to: dto.status },
    });

    return updated;
  }

  /**
   * Scoped appointment queries per user role
   */
  async getAppointments(user: any, query: QueryAppointmentDto) {
    const page = Number(query.page) || 1;
    const limit = Number(query.limit) || 10;
    const skip = (page - 1) * limit;

    const where: any = {};

    if (query.status) {
      where.status = query.status;
    }

    if (user.role === 'PATIENT') {
      const patient = await this.prisma.patient.findUnique({ where: { userId: user.id } });
      if (!patient) throw new NotFoundException({ code: 'PATIENT_NOT_FOUND' });
      where.patientId = patient.id;
    } else if (user.role === 'DOCTOR') {
      const doctor = await this.prisma.doctor.findUnique({ where: { userId: user.id } });
      if (!doctor) throw new NotFoundException({ code: 'DOCTOR_NOT_FOUND' });
      where.doctorId = doctor.id;
    }
    // ADMIN has unscoped access

    const [items, total] = await Promise.all([
      this.prisma.appointment.findMany({
        where,
        skip,
        take: limit,
        include: {
          doctor: { select: { id: true, name: true, specialization: true, fee: true, clinicAddress: true } },
          patient: { select: { id: true, name: true, gender: true, bloodGroup: true, emergencyContact: true, user: { select: { phone: true, email: true } } } },
          prescription: true,
          medicalRecord: true,
        },
        orderBy: { startAt: 'desc' },
      }),
      this.prisma.appointment.count({ where }),
    ]);

    return {
      items,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async getAppointmentById(id: string, user: any) {
    const appt = await this.prisma.appointment.findUnique({
      where: { id },
      include: {
        doctor: true,
        patient: true,
        prescription: true,
        medicalRecord: true,
      },
    });

    if (!appt) throw new NotFoundException({ code: 'APPOINTMENT_NOT_FOUND' });

    if (user.role === 'PATIENT' && appt.patient.userId !== user.id) {
      throw new ForbiddenException({ code: 'FORBIDDEN' });
    }
    if (user.role === 'DOCTOR' && appt.doctor.userId !== user.id) {
      throw new ForbiddenException({ code: 'FORBIDDEN' });
    }

    return appt;
  }
}
