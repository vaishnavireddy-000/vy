import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { VerifyDoctorDto, UpdateUserStatusDto, QueryUsersDto, QueryAuditLogsDto } from './dto/admin.dto';
import { AuditService } from '../audit/audit.service';

@Injectable()
export class AdminService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
  ) {}

  async verifyDoctor(adminId: string, doctorId: string, dto: VerifyDoctorDto) {
    const doctor = await this.prisma.doctor.findUnique({ where: { id: doctorId } });
    if (!doctor) throw new NotFoundException({ code: 'DOCTOR_NOT_FOUND', message: 'Doctor not found' });

    const updated = await this.prisma.doctor.update({
      where: { id: doctorId },
      data: { verified: dto.verified },
      include: { user: { select: { email: true } } },
    });

    await this.auditService.log({
      actorId: adminId,
      action: dto.verified ? 'DOCTOR_VERIFIED' : 'DOCTOR_UNVERIFIED',
      entity: 'Doctor',
      entityId: doctorId,
      metadata: { verified: dto.verified, doctorName: doctor.name },
    });

    return updated;
  }

  async listUsers(query: QueryUsersDto) {
    const page = Number(query.page) || 1;
    const limit = Number(query.limit) || 10;
    const skip = (page - 1) * limit;

    const where: any = {};
    if (query.role) where.role = query.role;
    if (query.status) where.status = query.status;

    const [users, total] = await Promise.all([
      this.prisma.user.findMany({
        where,
        skip,
        take: limit,
        select: {
          id: true,
          email: true,
          phone: true,
          role: true,
          status: true,
          createdAt: true,
          patient: { select: { id: true, name: true } },
          doctor: { select: { id: true, name: true, specialization: true, verified: true, licenseNo: true } },
        },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.user.count({ where }),
    ]);

    return {
      users,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async updateUserStatus(adminId: string, userId: string, dto: UpdateUserStatusDto) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundException({ code: 'USER_NOT_FOUND' });

    const updated = await this.prisma.user.update({
      where: { id: userId },
      data: { status: dto.status },
    });

    await this.auditService.log({
      actorId: adminId,
      action: `USER_STATUS_${dto.status}`,
      entity: 'User',
      entityId: userId,
      metadata: { previousStatus: user.status, newStatus: dto.status },
    });

    return updated;
  }

  async getAuditLogs(query: QueryAuditLogsDto) {
    const page = Number(query.page) || 1;
    const limit = Number(query.limit) || 20;
    const skip = (page - 1) * limit;

    const where: any = {};
    if (query.entity) where.entity = query.entity;
    if (query.action) where.action = query.action;

    const [logs, total] = await Promise.all([
      this.prisma.auditLog.findMany({
        where,
        skip,
        take: limit,
        include: {
          actor: { select: { id: true, email: true, role: true } },
        },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.auditLog.count({ where }),
    ]);

    return {
      logs: logs.map((log) => ({
        ...log,
        metadata: log.metadata ? JSON.parse(log.metadata) : null,
      })),
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }
}
