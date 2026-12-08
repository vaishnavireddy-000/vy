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
exports.DoctorsService = void 0;
const common_1 = require("@nestjs/common");
const prisma_service_1 = require("../../prisma/prisma.service");
const slot_generator_service_1 = require("../availability/slot-generator.service");
let DoctorsService = class DoctorsService {
    constructor(prisma, slotGenerator) {
        this.prisma = prisma;
        this.slotGenerator = slotGenerator;
    }
    async searchDoctors(query) {
        const page = Number(query.page) || 1;
        const limit = Number(query.limit) || 10;
        const skip = (page - 1) * limit;
        const where = {};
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
            if (query.minFee !== undefined)
                where.fee.gte = Number(query.minFee);
            if (query.maxFee !== undefined)
                where.fee.lte = Number(query.maxFee);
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
    async getDoctorById(id) {
        const doctor = await this.prisma.doctor.findUnique({
            where: { id },
            include: {
                rules: true,
                exceptions: true,
            },
        });
        if (!doctor) {
            throw new common_1.NotFoundException({
                code: 'DOCTOR_NOT_FOUND',
                message: 'Doctor not found',
            });
        }
        return doctor;
    }
    async getDoctorSlots(id, date) {
        return this.slotGenerator.getAvailableSlots(id, date);
    }
    async updateDoctorProfile(userId, dto) {
        const doctor = await this.prisma.doctor.findUnique({ where: { userId } });
        if (!doctor) {
            throw new common_1.NotFoundException({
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
    async getDoctorCalendar(userId, from, to) {
        const doctor = await this.prisma.doctor.findUnique({ where: { userId } });
        if (!doctor)
            throw new common_1.NotFoundException({ code: 'DOCTOR_NOT_FOUND' });
        const where = { doctorId: doctor.id };
        if (from || to) {
            where.startAt = {};
            if (from)
                where.startAt.gte = new Date(from);
            if (to)
                where.startAt.lte = new Date(to);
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
};
exports.DoctorsService = DoctorsService;
exports.DoctorsService = DoctorsService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService,
        slot_generator_service_1.SlotGeneratorService])
], DoctorsService);
//# sourceMappingURL=doctors.service.js.map