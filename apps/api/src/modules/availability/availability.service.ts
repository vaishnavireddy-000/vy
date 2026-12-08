import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateRuleDto, CreateExceptionDto } from './dto/create-rule.dto';

@Injectable()
export class AvailabilityService {
  constructor(private readonly prisma: PrismaService) {}

  async getDoctorAvailability(userId: string) {
    const doctor = await this.prisma.doctor.findUnique({
      where: { userId },
      include: {
        rules: { orderBy: { weekday: 'asc' } },
        exceptions: { orderBy: { date: 'asc' } },
      },
    });

    if (!doctor) {
      throw new NotFoundException({
        code: 'DOCTOR_NOT_FOUND',
        message: 'Doctor profile not found',
      });
    }

    return {
      rules: doctor.rules,
      exceptions: doctor.exceptions,
    };
  }

  async createRule(userId: string, dto: CreateRuleDto) {
    const doctor = await this.prisma.doctor.findUnique({ where: { userId } });
    if (!doctor) {
      throw new NotFoundException({ code: 'DOCTOR_NOT_FOUND', message: 'Doctor not found' });
    }

    // Check if a rule for this weekday already exists
    const existing = await this.prisma.availabilityRule.findFirst({
      where: { doctorId: doctor.id, weekday: dto.weekday },
    });

    if (existing) {
      // Update existing rule
      return this.prisma.availabilityRule.update({
        where: { id: existing.id },
        data: {
          startTime: dto.startTime,
          endTime: dto.endTime,
          slotMinutes: dto.slotMinutes || 30,
        },
      });
    }

    return this.prisma.availabilityRule.create({
      data: {
        doctorId: doctor.id,
        weekday: dto.weekday,
        startTime: dto.startTime,
        endTime: dto.endTime,
        slotMinutes: dto.slotMinutes || 30,
      },
    });
  }

  async deleteRule(userId: string, ruleId: string) {
    const doctor = await this.prisma.doctor.findUnique({ where: { userId } });
    if (!doctor) throw new NotFoundException({ code: 'DOCTOR_NOT_FOUND' });

    const rule = await this.prisma.availabilityRule.findFirst({
      where: { id: ruleId, doctorId: doctor.id },
    });
    if (!rule) throw new NotFoundException({ code: 'RULE_NOT_FOUND', message: 'Rule not found' });

    await this.prisma.availabilityRule.delete({ where: { id: ruleId } });
    return { success: true };
  }

  async createException(userId: string, dto: CreateExceptionDto) {
    const doctor = await this.prisma.doctor.findUnique({ where: { userId } });
    if (!doctor) throw new NotFoundException({ code: 'DOCTOR_NOT_FOUND' });

    const date = new Date(dto.date);

    return this.prisma.availabilityException.create({
      data: {
        doctorId: doctor.id,
        date,
        isBlocked: dto.isBlocked,
        startTime: dto.startTime || null,
        endTime: dto.endTime || null,
      },
    });
  }

  async deleteException(userId: string, exceptionId: string) {
    const doctor = await this.prisma.doctor.findUnique({ where: { userId } });
    if (!doctor) throw new NotFoundException({ code: 'DOCTOR_NOT_FOUND' });

    const ex = await this.prisma.availabilityException.findFirst({
      where: { id: exceptionId, doctorId: doctor.id },
    });
    if (!ex) throw new NotFoundException({ code: 'EXCEPTION_NOT_FOUND' });

    await this.prisma.availabilityException.delete({ where: { id: exceptionId } });
    return { success: true };
  }
}
