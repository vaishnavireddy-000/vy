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
exports.AvailabilityService = void 0;
const common_1 = require("@nestjs/common");
const prisma_service_1 = require("../../prisma/prisma.service");
let AvailabilityService = class AvailabilityService {
    constructor(prisma) {
        this.prisma = prisma;
    }
    async getDoctorAvailability(userId) {
        const doctor = await this.prisma.doctor.findUnique({
            where: { userId },
            include: {
                rules: { orderBy: { weekday: 'asc' } },
                exceptions: { orderBy: { date: 'asc' } },
            },
        });
        if (!doctor) {
            throw new common_1.NotFoundException({
                code: 'DOCTOR_NOT_FOUND',
                message: 'Doctor profile not found',
            });
        }
        return {
            rules: doctor.rules,
            exceptions: doctor.exceptions,
        };
    }
    async createRule(userId, dto) {
        const doctor = await this.prisma.doctor.findUnique({ where: { userId } });
        if (!doctor) {
            throw new common_1.NotFoundException({ code: 'DOCTOR_NOT_FOUND', message: 'Doctor not found' });
        }
        const existing = await this.prisma.availabilityRule.findFirst({
            where: { doctorId: doctor.id, weekday: dto.weekday },
        });
        if (existing) {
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
    async deleteRule(userId, ruleId) {
        const doctor = await this.prisma.doctor.findUnique({ where: { userId } });
        if (!doctor)
            throw new common_1.NotFoundException({ code: 'DOCTOR_NOT_FOUND' });
        const rule = await this.prisma.availabilityRule.findFirst({
            where: { id: ruleId, doctorId: doctor.id },
        });
        if (!rule)
            throw new common_1.NotFoundException({ code: 'RULE_NOT_FOUND', message: 'Rule not found' });
        await this.prisma.availabilityRule.delete({ where: { id: ruleId } });
        return { success: true };
    }
    async createException(userId, dto) {
        const doctor = await this.prisma.doctor.findUnique({ where: { userId } });
        if (!doctor)
            throw new common_1.NotFoundException({ code: 'DOCTOR_NOT_FOUND' });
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
    async deleteException(userId, exceptionId) {
        const doctor = await this.prisma.doctor.findUnique({ where: { userId } });
        if (!doctor)
            throw new common_1.NotFoundException({ code: 'DOCTOR_NOT_FOUND' });
        const ex = await this.prisma.availabilityException.findFirst({
            where: { id: exceptionId, doctorId: doctor.id },
        });
        if (!ex)
            throw new common_1.NotFoundException({ code: 'EXCEPTION_NOT_FOUND' });
        await this.prisma.availabilityException.delete({ where: { id: exceptionId } });
        return { success: true };
    }
};
exports.AvailabilityService = AvailabilityService;
exports.AvailabilityService = AvailabilityService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService])
], AvailabilityService);
//# sourceMappingURL=availability.service.js.map