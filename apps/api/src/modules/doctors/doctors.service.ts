import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { DoctorQueryDto, UpdateDoctorDto } from './dto/doctor-query.dto';
import { SlotGeneratorService } from '../availability/slot-generator.service';

@Injectable()
export class DoctorsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly slotGenerator: SlotGeneratorService,
  ) {}

  async searchDoctors(query: DoctorQueryDto) {
    const page = Number(query.page) || 1;
    const limit = Number(query.limit) || 10;
    const skip = (page - 1) * limit;

    const where: any = {};

    if (query.search) {
      where.OR = [
        { name: { contains: query.search } },
        { clinicAddress: { contains: query.search } },
        { qualifications: { contains: query.search } },
      ];
    }

    if (query.specialization) {
      where.specialization = { contains: query.specialization };
    }

    if (query.minFee !== undefined || query.maxFee !== undefined) {
      where.fee = {};
      if (query.minFee !== undefined) where.fee.gte = Number(query.minFee);
      if (query.maxFee !== undefined) where.fee.lte = Number(query.maxFee);
    }

    if (query.verified !== undefined) {
      where.verified = query.verified;
    }

    const [doctors, total] = await Promise.all([
      this.prisma.doctor.findMany({
        where,
        skip,
        take: limit,
        include: {
          rules: { select: { weekday: true, startTime: true, endTime: true, slotMinutes: true } },
        },
        orderBy: [{ verified: 'desc' }, { experienceYears: 'desc' }],
      }),
      this.prisma.doctor.count({ where }),
    ]);

    return {
      doctors,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async getDoctorById(id: string) {
    const doctor = await this.prisma.doctor.findUnique({
      where: { id },
      include: {
        rules: true,
        exceptions: true,
      },
    });

    if (!doctor) {
      throw new NotFoundException({
        code: 'DOCTOR_NOT_FOUND',
        message: 'Doctor not found',
      });
    }

    return doctor;
  }

  async getDoctorSlots(id: string, date: string) {
    return this.slotGenerator.getAvailableSlots(id, date);
  }

  async updateDoctorProfile(userId: string, dto: UpdateDoctorDto) {
    const doctor = await this.prisma.doctor.findUnique({ where: { userId } });
    if (!doctor) {
      throw new NotFoundException({
        code: 'DOCTOR_NOT_FOUND',
        message: 'Doctor profile not found',
      });
    }

    if (dto.phone) {
      await this.prisma.user.update({
        where: { id: userId },
        data: { phone: dto.phone },
      });
    }

    return this.prisma.doctor.update({
      where: { userId },
      data: {
        name: dto.name !== undefined ? dto.name : undefined,
        specialization: dto.specialization !== undefined ? dto.specialization : undefined,
        qualifications: dto.qualifications !== undefined ? dto.qualifications : undefined,
        experienceYears: dto.experienceYears !== undefined ? dto.experienceYears : undefined,
        fee: dto.fee !== undefined ? dto.fee : undefined,
        clinicAddress: dto.clinicAddress !== undefined ? dto.clinicAddress : undefined,
      },
    });
  }

  async getDoctorCalendar(userId: string, from?: string, to?: string) {
    const doctor = await this.prisma.doctor.findUnique({ where: { userId } });
    if (!doctor) throw new NotFoundException({ code: 'DOCTOR_NOT_FOUND' });

    const where: any = { doctorId: doctor.id };

    if (from || to) {
      where.startAt = {};
      if (from) where.startAt.gte = new Date(from);
      if (to) where.startAt.lte = new Date(to);
    }

    const appointments = await this.prisma.appointment.findMany({
      where,
      include: {
        patient: { select: { id: true, name: true, gender: true, bloodGroup: true, emergencyContact: true } },
      },
      orderBy: { startAt: 'asc' },
    });

    return { appointments };
  }
}
