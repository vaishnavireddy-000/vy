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
exports.PatientsService = void 0;
const common_1 = require("@nestjs/common");
const prisma_service_1 = require("../../prisma/prisma.service");
let PatientsService = class PatientsService {
    constructor(prisma) {
        this.prisma = prisma;
    }
    async getProfile(userId) {
        const patient = await this.prisma.patient.findUnique({
            where: { userId },
            include: {
                user: { select: { email: true, phone: true, role: true, createdAt: true } },
            },
        });
        if (!patient) {
            throw new common_1.NotFoundException({
                code: 'PATIENT_NOT_FOUND',
                message: 'Patient profile not found',
            });
        }
        return patient;
    }
    async updateProfile(userId, dto) {
        const patient = await this.prisma.patient.findUnique({ where: { userId } });
        if (!patient) {
            throw new common_1.NotFoundException({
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
    async getMyRecords(userId) {
        const patient = await this.prisma.patient.findUnique({ where: { userId } });
        if (!patient) {
            throw new common_1.NotFoundException({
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
};
exports.PatientsService = PatientsService;
exports.PatientsService = PatientsService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService])
], PatientsService);
//# sourceMappingURL=patients.service.js.map