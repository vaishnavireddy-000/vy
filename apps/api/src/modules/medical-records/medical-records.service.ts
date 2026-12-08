import { Injectable, NotFoundException, ForbiddenException, ConflictException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateMedicalRecordDto } from './dto/create-medical-record.dto';
import { AuditService } from '../audit/audit.service';

@Injectable()
export class MedicalRecordsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
  ) {}

  async createRecord(userId: string, appointmentId: string, dto: CreateMedicalRecordDto) {
    const doctor = await this.prisma.doctor.findUnique({ where: { userId } });
    if (!doctor) throw new ForbiddenException({ code: 'FORBIDDEN', message: 'Doctor profile required' });

    const appt = await this.prisma.appointment.findUnique({
      where: { id: appointmentId },
      include: { medicalRecord: true },
    });

    if (!appt) throw new NotFoundException({ code: 'APPOINTMENT_NOT_FOUND', message: 'Appointment not found' });

    // Authorization: Only treating doctor can write record
    if (appt.doctorId !== doctor.id) {
      throw new ForbiddenException({
        code: 'FORBIDDEN',
        message: 'Only the doctor conducting this appointment can add clinical medical records',
      });
    }

    if (appt.medicalRecord) {
      throw new ConflictException({
        code: 'RECORD_ALREADY_EXISTS',
        message: 'Medical record already exists for this appointment',
      });
    }

    const record = await this.prisma.$transaction(async (tx) => {
      const rec = await tx.medicalRecord.create({
        data: {
          patientId: appt.patientId,
          doctorId: doctor.id,
          appointmentId: appt.id,
          diagnosis: dto.diagnosis,
          notes: dto.notes,
          attachments: dto.attachments ? JSON.stringify(dto.attachments) : null,
        },
      });

      // Update appointment to COMPLETED if not already
      if (appt.status !== 'COMPLETED') {
        await tx.appointment.update({
          where: { id: appt.id },
          data: { status: 'COMPLETED' },
        });
      }

      return rec;
    });

    await this.auditService.log({
      actorId: userId,
      action: 'MEDICAL_RECORD_CREATED',
      entity: 'MedicalRecord',
      entityId: record.id,
      metadata: { appointmentId },
    });

    return {
      ...record,
      attachments: record.attachments ? JSON.parse(record.attachments) : [],
    };
  }

  async getRecordByAppointment(user: any, appointmentId: string) {
    const appt = await this.prisma.appointment.findUnique({
      where: { id: appointmentId },
      include: {
        patient: true,
        doctor: true,
        medicalRecord: true,
      },
    });

    if (!appt || !appt.medicalRecord) {
      throw new NotFoundException({ code: 'RECORD_NOT_FOUND', message: 'Medical record not found for this appointment' });
    }

    // Authorization: patient or assigned doctor or admin
    if (user.role === 'PATIENT' && appt.patient.userId !== user.id) {
      throw new ForbiddenException({ code: 'FORBIDDEN' });
    }
    if (user.role === 'DOCTOR' && appt.doctor.userId !== user.id) {
      throw new ForbiddenException({ code: 'FORBIDDEN' });
    }

    return {
      ...appt.medicalRecord,
      attachments: appt.medicalRecord.attachments ? JSON.parse(appt.medicalRecord.attachments) : [],
      doctor: { name: appt.doctor.name, specialization: appt.doctor.specialization },
      patient: { name: appt.patient.name },
    };
  }
}
