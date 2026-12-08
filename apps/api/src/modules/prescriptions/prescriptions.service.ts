import { Injectable, NotFoundException, ForbiddenException, ConflictException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreatePrescriptionDto } from './dto/create-prescription.dto';
import { AuditService } from '../audit/audit.service';

@Injectable()
export class PrescriptionsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
  ) {}

  async createPrescription(userId: string, appointmentId: string, dto: CreatePrescriptionDto) {
    const doctor = await this.prisma.doctor.findUnique({ where: { userId } });
    if (!doctor) throw new ForbiddenException({ code: 'FORBIDDEN', message: 'Doctor profile required' });

    const appt = await this.prisma.appointment.findUnique({
      where: { id: appointmentId },
      include: { prescription: true },
    });

    if (!appt) throw new NotFoundException({ code: 'APPOINTMENT_NOT_FOUND', message: 'Appointment not found' });

    // Authorization: Only the treating doctor can write prescription
    if (appt.doctorId !== doctor.id) {
      throw new ForbiddenException({
        code: 'FORBIDDEN',
        message: 'Only the doctor conducting this appointment can issue prescriptions',
      });
    }

    if (appt.prescription) {
      throw new ConflictException({
        code: 'PRESCRIPTION_ALREADY_EXISTS',
        message: 'A prescription has already been created for this appointment',
      });
    }

    const prescription = await this.prisma.$transaction(async (tx) => {
      const pres = await tx.prescription.create({
        data: {
          patientId: appt.patientId,
          doctorId: doctor.id,
          appointmentId: appt.id,
          medicines: JSON.stringify(dto.medicines),
          instructions: dto.instructions || null,
        },
      });

      // Update appointment status to COMPLETED
      if (appt.status !== 'COMPLETED') {
        await tx.appointment.update({
          where: { id: appt.id },
          data: { status: 'COMPLETED' },
        });
      }

      return pres;
    });

    await this.auditService.log({
      actorId: userId,
      action: 'PRESCRIPTION_ISSUED',
      entity: 'Prescription',
      entityId: prescription.id,
      metadata: { appointmentId, medicineCount: dto.medicines.length },
    });

    return {
      ...prescription,
      medicines: JSON.parse(prescription.medicines),
    };
  }

  async getPrescriptionByAppointment(user: any, appointmentId: string) {
    const appt = await this.prisma.appointment.findUnique({
      where: { id: appointmentId },
      include: {
        patient: true,
        doctor: true,
        prescription: true,
      },
    });

    if (!appt || !appt.prescription) {
      throw new NotFoundException({ code: 'PRESCRIPTION_NOT_FOUND', message: 'Prescription not found for this appointment' });
    }

    // Role check
    if (user.role === 'PATIENT' && appt.patient.userId !== user.id) {
      throw new ForbiddenException({ code: 'FORBIDDEN' });
    }
    if (user.role === 'DOCTOR' && appt.doctor.userId !== user.id) {
      throw new ForbiddenException({ code: 'FORBIDDEN' });
    }

    return {
      ...appt.prescription,
      medicines: JSON.parse(appt.prescription.medicines),
      doctor: { name: appt.doctor.name, specialization: appt.doctor.specialization, clinicAddress: appt.doctor.clinicAddress },
      patient: { name: appt.patient.name, gender: appt.patient.gender, bloodGroup: appt.patient.bloodGroup },
      appointment: { startAt: appt.startAt },
    };
  }
}
