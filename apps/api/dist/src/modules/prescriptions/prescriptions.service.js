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
exports.PrescriptionsService = void 0;
const common_1 = require("@nestjs/common");
const prisma_service_1 = require("../../prisma/prisma.service");
const audit_service_1 = require("../audit/audit.service");
let PrescriptionsService = class PrescriptionsService {
    constructor(prisma, auditService) {
        this.prisma = prisma;
        this.auditService = auditService;
    }
    async createPrescription(userId, appointmentId, dto) {
        const doctor = await this.prisma.doctor.findUnique({ where: { userId } });
        if (!doctor)
            throw new common_1.ForbiddenException({ code: 'FORBIDDEN', message: 'Doctor profile required' });
        const appt = await this.prisma.appointment.findUnique({
            where: { id: appointmentId },
            include: { prescription: true },
        });
        if (!appt)
            throw new common_1.NotFoundException({ code: 'APPOINTMENT_NOT_FOUND', message: 'Appointment not found' });
        if (appt.doctorId !== doctor.id) {
            throw new common_1.ForbiddenException({
                code: 'FORBIDDEN',
                message: 'Only the doctor conducting this appointment can issue prescriptions',
            });
        }
        if (appt.prescription) {
            throw new common_1.ConflictException({
                code: 'PRESCRIPTION_ALREADY_EXISTS',
                message: 'A prescription has already been created for this appointment',
            });
        }
        const prescription = await this.prisma.$transaction(async (tx) => {
            const pres = await tx.prescription.create({
                data: {
                    patientId: appt.patientId,
                    doctorId: doctor.id,
                    appointmentId: appt.id,
                    medicines: JSON.stringify(dto.medicines),
                    instructions: dto.instructions || null,
                },
            });
            if (appt.status !== 'COMPLETED') {
                await tx.appointment.update({
                    where: { id: appt.id },
                    data: { status: 'COMPLETED' },
                });
            }
            return pres;
        });
        await this.auditService.log({
            actorId: userId,
            action: 'PRESCRIPTION_ISSUED',
            entity: 'Prescription',
            entityId: prescription.id,
            metadata: { appointmentId, medicineCount: dto.medicines.length },
        });
        return {
            ...prescription,
            medicines: JSON.parse(prescription.medicines),
        };
    }
    async getPrescriptionByAppointment(user, appointmentId) {
        const appt = await this.prisma.appointment.findUnique({
            where: { id: appointmentId },
            include: {
                patient: true,
                doctor: true,
                prescription: true,
            },
        });
        if (!appt || !appt.prescription) {
            throw new common_1.NotFoundException({ code: 'PRESCRIPTION_NOT_FOUND', message: 'Prescription not found for this appointment' });
        }
        if (user.role === 'PATIENT' && appt.patient.userId !== user.id) {
            throw new common_1.ForbiddenException({ code: 'FORBIDDEN' });
        }
        if (user.role === 'DOCTOR' && appt.doctor.userId !== user.id) {
            throw new common_1.ForbiddenException({ code: 'FORBIDDEN' });
        }
        return {
            ...appt.prescription,
            medicines: JSON.parse(appt.prescription.medicines),
            doctor: { name: appt.doctor.name, specialization: appt.doctor.specialization, clinicAddress: appt.doctor.clinicAddress },
            patient: { name: appt.patient.name, gender: appt.patient.gender, bloodGroup: appt.patient.bloodGroup },
            appointment: { startAt: appt.startAt },
        };
    }
};
exports.PrescriptionsService = PrescriptionsService;
exports.PrescriptionsService = PrescriptionsService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService,
        audit_service_1.AuditService])
], PrescriptionsService);
//# sourceMappingURL=prescriptions.service.js.map