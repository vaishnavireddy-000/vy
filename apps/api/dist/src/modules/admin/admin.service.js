"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AdminService = void 0;
const common_1 = require("@nestjs/common");
const prisma_service_1 = require("../../prisma/prisma.service");
const audit_service_1 = require("../audit/audit.service");
let AdminService = class AdminService {
    constructor(prisma, auditService) {
        this.prisma = prisma;
        this.auditService = auditService;
    }
    async verifyDoctor(adminId, doctorId, dto) {
        const doctor = await this.prisma.doctor.findUnique({ where: { id: doctorId } });
        if (!doctor)
            throw new common_1.NotFoundException({ code: 'DOCTOR_NOT_FOUND', message: 'Doctor not found' });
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
    async listUsers(query) {
        const page = Number(query.page) || 1;
        const limit = Number(query.limit) || 10;
        const skip = (page - 1) * limit;
        const where = {};
        if (query.role)
            where.role = query.role;
        if (query.status)
            where.status = query.status;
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
    async updateUserStatus(adminId, userId, dto) {
        const user = await this.prisma.user.findUnique({ where: { id: userId } });
        if (!user)
            throw new common_1.NotFoundException({ code: 'USER_NOT_FOUND' });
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
    async getAuditLogs(query) {
        const page = Number(query.page) || 1;
        const limit = Number(query.limit) || 20;
        const skip = (page - 1) * limit;
        const where = {};
        if (query.entity)
            where.entity = query.entity;
        if (query.action)
            where.action = query.action;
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
};
exports.AdminService = AdminService;
exports.AdminService = AdminService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService,
        audit_service_1.AuditService])
], AdminService);
//# sourceMappingURL=admin.service.js.map