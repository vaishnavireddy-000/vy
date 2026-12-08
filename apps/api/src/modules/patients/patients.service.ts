import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { UpdatePatientDto } from './dto/update-patient.dto';

@Injectable()
export class PatientsService {
  constructor(private readonly prisma: PrismaService) {}

  async getProfile(userId: string) {
    const patient = await this.prisma.patient.findUnique({
      where: { userId },
      include: {
        user: { select: { email: true, phone: true, role: true, createdAt: true } },
      },
    });

    if (!patient) {
      throw new NotFoundException({
        code: 'PATIENT_NOT_FOUND',
        message: 'Patient profile not found',
      });
    }

    return patient;
  }

  async updateProfile(userId: string, dto: UpdatePatientDto) {
    const patient = await this.prisma.patient.findUnique({ where: { userId } });
    if (!patient) {
      throw new NotFoundException({
        code: 'PATIENT_NOT_FOUND',
        message: 'Patient profile not found',
      });
    }

    if (dto.phone) {
      await this.prisma.user.update({
        where: { id: userId },
        data: { phone: dto.phone },
      });
    }

    return this.prisma.patient.update({
      where: { userId },
      data: {
        name: dto.name !== undefined ? dto.name : undefined,
        dob: dto.dob ? new Date(dto.dob) : undefined,
        gender: dto.gender !== undefined ? dto.gender : undefined,
        address: dto.address !== undefined ? dto.address : undefined,
        bloodGroup: dto.bloodGroup !== undefined ? dto.bloodGroup : undefined,
        emergencyContact: dto.emergencyContact !== undefined ? dto.emergencyContact : undefined,
      },
      include: {
        user: { select: { email: true, phone: true } },
      },
    });
  }

  async getMyRecords(userId: string) {
    const patient = await this.prisma.patient.findUnique({ where: { userId } });
    if (!patient) {
      throw new NotFoundException({
        code: 'PATIENT_NOT_FOUND',
        message: 'Patient profile not found',
      });
    }

    const [medicalRecords, prescriptions] = await Promise.all([
      this.prisma.medicalRecord.findMany({
        where: { patientId: patient.id },
        include: {
          doctor: { select: { name: true, specialization: true } },
          appointment: { select: { startAt: true, endAt: true, reason: true } },
        },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.prescription.findMany({
        where: { patientId: patient.id },
        include: {
          doctor: { select: { name: true, specialization: true } },
          appointment: { select: { startAt: true } },
        },
        orderBy: { createdAt: 'desc' },
      }),
    ]);

    return {
      medicalRecords: medicalRecords.map((r) => ({
        ...r,
        attachments: r.attachments ? JSON.parse(r.attachments) : [],
      })),
      prescriptions: prescriptions.map((p) => ({
        ...p,
        medicines: p.medicines ? JSON.parse(p.medicines) : [],
      })),
    };
  }
}
