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
exports.MedicalRecordsService = void 0;
const common_1 = require("@nestjs/common");
const prisma_service_1 = require("../../prisma/prisma.service");
const audit_service_1 = require("../audit/audit.service");
let MedicalRecordsService = class MedicalRecordsService {
    constructor(prisma, auditService) {
        this.prisma = prisma;
        this.auditService = auditService;
    }
    async createRecord(userId, appointmentId, dto) {
        const doctor = await this.prisma.doctor.findUnique({ where: { userId } });
        if (!doctor)
            throw new common_1.ForbiddenException({ code: 'FORBIDDEN', message: 'Doctor profile required' });
        const appt = await this.prisma.appointment.findUnique({
            where: { id: appointmentId },
            include: { medicalRecord: true },
        });
        if (!appt)
            throw new common_1.NotFoundException({ code: 'APPOINTMENT_NOT_FOUND', message: 'Appointment not found' });
        if (appt.doctorId !== doctor.id) {
            throw new common_1.ForbiddenException({
                code: 'FORBIDDEN',
                message: 'Only the doctor conducting this appointment can add clinical medical records',
            });
        }
        if (appt.medicalRecord) {
            throw new common_1.ConflictException({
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
    async getRecordByAppointment(user, appointmentId) {
        const appt = await this.prisma.appointment.findUnique({
            where: { id: appointmentId },
            include: {
                patient: true,
                doctor: true,
                medicalRecord: true,
            },
        });
        if (!appt || !appt.medicalRecord) {
            throw new common_1.NotFoundException({ code: 'RECORD_NOT_FOUND', message: 'Medical record not found for this appointment' });
        }
        if (user.role === 'PATIENT' && appt.patient.userId !== user.id) {
            throw new common_1.ForbiddenException({ code: 'FORBIDDEN' });
        }
        if (user.role === 'DOCTOR' && appt.doctor.userId !== user.id) {
            throw new common_1.ForbiddenException({ code: 'FORBIDDEN' });
        }
        return {
            ...appt.medicalRecord,
            attachments: appt.medicalRecord.attachments ? JSON.parse(appt.medicalRecord.attachments) : [],
            doctor: { name: appt.doctor.name, specialization: appt.doctor.specialization },
            patient: { name: appt.patient.name },
        };
    }
};
exports.MedicalRecordsService = MedicalRecordsService;
exports.MedicalRecordsService = MedicalRecordsService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService,
        audit_service_1.AuditService])
], MedicalRecordsService);
//# sourceMappingURL=medical-records.service.js.map