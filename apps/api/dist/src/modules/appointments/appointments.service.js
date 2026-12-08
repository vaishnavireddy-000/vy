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
exports.AppointmentsService = void 0;
const common_1 = require("@nestjs/common");
const prisma_service_1 = require("../../prisma/prisma.service");
const slot_lock_service_1 = require("../../common/locks/slot-lock.service");
const queue_service_1 = require("../notifications/queue.service");
const audit_service_1 = require("../audit/audit.service");
let AppointmentsService = class AppointmentsService {
    constructor(prisma, slotLockService, notificationService, auditService) {
        this.prisma = prisma;
        this.slotLockService = slotLockService;
        this.notificationService = notificationService;
        this.auditService = auditService;
        this.cutoffHours = parseInt(process.env.APPOINTMENT_CANCEL_CUTOFF_HOURS || '2', 10);
    }
    async bookAppointment(userId, dto) {
        const patient = await this.prisma.patient.findUnique({ where: { userId } });
        if (!patient) {
            throw new common_1.NotFoundException({
                code: 'PATIENT_NOT_FOUND',
                message: 'Patient profile required to book an appointment',
            });
        }
        const doctor = await this.prisma.doctor.findUnique({
            where: { id: dto.doctorId },
            include: { user: true },
        });
        if (!doctor) {
            throw new common_1.NotFoundException({ code: 'DOCTOR_NOT_FOUND', message: 'Doctor not found' });
        }
        const startAt = new Date(dto.startAt);
        if (isNaN(startAt.getTime()) || startAt.getTime() <= Date.now()) {
            throw new common_1.BadRequestException({
                code: 'INVALID_SLOT_TIME',
                message: 'Appointment slot must be a valid future date and time',
            });
        }
        const startAtIso = startAt.toISOString();
        const lockToken = await this.slotLockService.acquireLock(dto.doctorId, startAtIso);
        if (!lockToken) {
            throw new common_1.ConflictException({
                code: 'SLOT_LOCKED',
                message: 'This consultation slot is currently being booked by another patient. Please select another slot.',
            });
        }
        try {
            const appointment = await this.prisma.$transaction(async (tx) => {
                const conflicting = await tx.appointment.findFirst({
                    where: {
                        doctorId: dto.doctorId,
                        startAt,
                        status: { not: 'CANCELLED' },
                    },
                });
                if (conflicting) {
                    throw new common_1.ConflictException({
                        code: 'SLOT_ALREADY_BOOKED',
                        message: 'This slot is already reserved. Please choose another slot.',
                    });
                }
                const endAt = new Date(startAt.getTime() + 30 * 60 * 1000);
                const newAppt = await tx.appointment.create({
                    data: {
                        patientId: patient.id,
                        doctorId: doctor.id,
                        startAt,
                        endAt,
                        status: 'BOOKED',
                        reason: dto.reason || null,
                    },
                    include: {
                        doctor: { select: { id: true, name: true, specialization: true, fee: true } },
                        patient: { select: { id: true, name: true } },
                    },
                });
                return newAppt;
            });
            await this.notificationService.scheduleAppointmentReminders(appointment.id, userId, doctor.name, startAt);
            await this.auditService.log({
                actorId: userId,
                action: 'APPOINTMENT_BOOKED',
                entity: 'Appointment',
                entityId: appointment.id,
                metadata: { doctorId: doctor.id, startAt: startAtIso },
            });
            return appointment;
        }
        finally {
            await this.slotLockService.releaseLock(dto.doctorId, startAtIso, lockToken);
        }
    }
    async rescheduleAppointment(userId, userRole, appointmentId, dto) {
        const appointment = await this.prisma.appointment.findUnique({
            where: { id: appointmentId },
            include: { patient: true, doctor: true },
        });
        if (!appointment) {
            throw new common_1.NotFoundException({ code: 'APPOINTMENT_NOT_FOUND', message: 'Appointment not found' });
        }
        if (userRole === 'PATIENT' && appointment.patient.userId !== userId) {
            throw new common_1.ForbiddenException({ code: 'FORBIDDEN', message: 'Not authorized to reschedule this appointment' });
        }
        if (userRole === 'DOCTOR' && appointment.doctor.userId !== userId) {
            throw new common_1.ForbiddenException({ code: 'FORBIDDEN', message: 'Not authorized to reschedule this appointment' });
        }
        if (['COMPLETED', 'CANCELLED', 'NO_SHOW'].includes(appointment.status)) {
            throw new common_1.UnprocessableEntityException({
                code: 'INVALID_STATUS',
                message: `Cannot reschedule an appointment in status '${appointment.status}'`,
            });
        }
        if (userRole === 'PATIENT') {
            const now = Date.now();
            const diffHours = (appointment.startAt.getTime() - now) / (1000 * 60 * 60);
            if (diffHours < this.cutoffHours) {
                throw new common_1.UnprocessableEntityException({
                    code: 'CUTOFF_PASSED',
                    message: `Rescheduling is permitted only up to ${this.cutoffHours} hours prior to the appointment.`,
                });
            }
        }
        const newStartAt = new Date(dto.newStartAt);
        if (isNaN(newStartAt.getTime()) || newStartAt.getTime() <= Date.now()) {
            throw new common_1.BadRequestException({
                code: 'INVALID_SLOT_TIME',
                message: 'New appointment slot must be in the future',
            });
        }
        const newStartIso = newStartAt.toISOString();
        const lockToken = await this.slotLockService.acquireLock(appointment.doctorId, newStartIso);
        if (!lockToken) {
            throw new common_1.ConflictException({
                code: 'SLOT_LOCKED',
                message: 'The requested new slot is currently being reserved by another patient.',
            });
        }
        try {
            const updated = await this.prisma.$transaction(async (tx) => {
                const conflict = await tx.appointment.findFirst({
                    where: {
                        doctorId: appointment.doctorId,
                        startAt: newStartAt,
                        status: { not: 'CANCELLED' },
                        id: { not: appointment.id },
                    },
                });
                if (conflict) {
                    throw new common_1.ConflictException({
                        code: 'SLOT_ALREADY_BOOKED',
                        message: 'The requested new slot is already booked.',
                    });
                }
                const newEndAt = new Date(newStartAt.getTime() + 30 * 60 * 1000);
                return tx.appointment.update({
                    where: { id: appointment.id },
                    data: {
                        startAt: newStartAt,
                        endAt: newEndAt,
                        status: 'RESCHEDULED',
                        reason: dto.reason ? `${appointment.reason || ''} [Rescheduled: ${dto.reason}]` : appointment.reason,
                    },
                    include: { doctor: true, patient: true },
                });
            });
            await this.notificationService.cancelAppointmentReminders(appointment.id);
            await this.notificationService.scheduleAppointmentReminders(appointment.id, appointment.patient.userId, appointment.doctor.name, newStartAt);
            await this.auditService.log({
                actorId: userId,
                action: 'APPOINTMENT_RESCHEDULED',
                entity: 'Appointment',
                entityId: appointment.id,
                metadata: { oldStart: appointment.startAt, newStart: newStartIso },
            });
            return updated;
        }
        finally {
            await this.slotLockService.releaseLock(appointment.doctorId, newStartIso, lockToken);
        }
    }
    async cancelAppointment(userId, userRole, appointmentId, dto) {
        const appointment = await this.prisma.appointment.findUnique({
            where: { id: appointmentId },
            include: { patient: true, doctor: true },
        });
        if (!appointment) {
            throw new common_1.NotFoundException({ code: 'APPOINTMENT_NOT_FOUND', message: 'Appointment not found' });
        }
        if (userRole === 'PATIENT' && appointment.patient.userId !== userId) {
            throw new common_1.ForbiddenException({ code: 'FORBIDDEN', message: 'Not authorized to cancel this appointment' });
        }
        if (userRole === 'DOCTOR' && appointment.doctor.userId !== userId) {
            throw new common_1.ForbiddenException({ code: 'FORBIDDEN', message: 'Not authorized to cancel this appointment' });
        }
        if (['COMPLETED', 'CANCELLED', 'NO_SHOW'].includes(appointment.status)) {
            throw new common_1.UnprocessableEntityException({
                code: 'INVALID_STATUS',
                message: `Appointment is already in terminal state '${appointment.status}'`,
            });
        }
        if (userRole === 'PATIENT') {
            const now = Date.now();
            const diffHours = (appointment.startAt.getTime() - now) / (1000 * 60 * 60);
            if (diffHours < this.cutoffHours) {
                throw new common_1.UnprocessableEntityException({
                    code: 'CUTOFF_PASSED',
                    message: `Cancellations are allowed only up to ${this.cutoffHours} hours before the appointment.`,
                });
            }
        }
        const cancelled = await this.prisma.appointment.update({
            where: { id: appointment.id },
            data: {
                status: 'CANCELLED',
                cancelledBy: userRole,
                cancelReason: dto.reason,
            },
            include: { doctor: true, patient: true },
        });
        await this.notificationService.cancelAppointmentReminders(appointment.id);
        await this.notificationService.dispatchNotification({
            appointmentId: appointment.id,
            userId: appointment.patient.userId,
            type: 'CANCELLED',
            channel: 'EMAIL',
            message: `Your appointment with Dr. ${appointment.doctor.name} on ${appointment.startAt.toUTCString()} has been cancelled.`,
            scheduledFor: new Date().toISOString(),
        });
        await this.auditService.log({
            actorId: userId,
            action: 'APPOINTMENT_CANCELLED',
            entity: 'Appointment',
            entityId: appointment.id,
            metadata: { reason: dto.reason, cancelledBy: userRole },
        });
        return cancelled;
    }
    async updateStatus(userId, userRole, appointmentId, dto) {
        const appointment = await this.prisma.appointment.findUnique({
            where: { id: appointmentId },
            include: { doctor: true },
        });
        if (!appointment) {
            throw new common_1.NotFoundException({ code: 'APPOINTMENT_NOT_FOUND', message: 'Appointment not found' });
        }
        if (userRole === 'DOCTOR' && appointment.doctor.userId !== userId) {
            throw new common_1.ForbiddenException({ code: 'FORBIDDEN', message: 'Only the assigned doctor can update status' });
        }
        const validTransitions = {
            BOOKED: ['CONFIRMED', 'CANCELLED'],
            RESCHEDULED: ['CONFIRMED', 'CANCELLED'],
            CONFIRMED: ['COMPLETED', 'NO_SHOW', 'CANCELLED'],
            COMPLETED: [],
            CANCELLED: [],
            NO_SHOW: [],
        };
        const allowed = validTransitions[appointment.status] || [];
        if (!allowed.includes(dto.status)) {
            throw new common_1.UnprocessableEntityException({
                code: 'INVALID_STATUS_TRANSITION',
                message: `Cannot transition appointment from '${appointment.status}' to '${dto.status}'. Allowed: [${allowed.join(', ')}]`,
            });
        }
        const updated = await this.prisma.appointment.update({
            where: { id: appointmentId },
            data: { status: dto.status },
            include: { doctor: true, patient: true },
        });
        await this.auditService.log({
            actorId: userId,
            action: `APPOINTMENT_STATUS_${dto.status}`,
            entity: 'Appointment',
            entityId: appointment.id,
            metadata: { from: appointment.status, to: dto.status },
        });
        return updated;
    }
    async getAppointments(user, query) {
        const page = Number(query.page) || 1;
        const limit = Number(query.limit) || 10;
        const skip = (page - 1) * limit;
        const where = {};
        if (query.status) {
            where.status = query.status;
        }
        if (user.role === 'PATIENT') {
            const patient = await this.prisma.patient.findUnique({ where: { userId: user.id } });
            if (!patient)
                throw new common_1.NotFoundException({ code: 'PATIENT_NOT_FOUND' });
            where.patientId = patient.id;
        }
        else if (user.role === 'DOCTOR') {
            const doctor = await this.prisma.doctor.findUnique({ where: { userId: user.id } });
            if (!doctor)
                throw new common_1.NotFoundException({ code: 'DOCTOR_NOT_FOUND' });
            where.doctorId = doctor.id;
        }
        const [items, total] = await Promise.all([
            this.prisma.appointment.findMany({
                where,
                skip,
                take: limit,
                include: {
                    doctor: { select: { id: true, name: true, specialization: true, fee: true, clinicAddress: true } },
                    patient: { select: { id: true, name: true, gender: true, bloodGroup: true, emergencyContact: true, user: { select: { phone: true, email: true } } } },
                    prescription: true,
                    medicalRecord: true,
                },
                orderBy: { startAt: 'desc' },
            }),
            this.prisma.appointment.count({ where }),
        ]);
        return {
            items,
            total,
            page,
            limit,
            totalPages: Math.ceil(total / limit),
        };
    }
    async getAppointmentById(id, user) {
        const appt = await this.prisma.appointment.findUnique({
            where: { id },
            include: {
                doctor: true,
                patient: true,
                prescription: true,
                medicalRecord: true,
            },
        });
        if (!appt)
            throw new common_1.NotFoundException({ code: 'APPOINTMENT_NOT_FOUND' });
        if (user.role === 'PATIENT' && appt.patient.userId !== user.id) {
            throw new common_1.ForbiddenException({ code: 'FORBIDDEN' });
        }
        if (user.role === 'DOCTOR' && appt.doctor.userId !== user.id) {
            throw new common_1.ForbiddenException({ code: 'FORBIDDEN' });
        }
        return appt;
    }
};
exports.AppointmentsService = AppointmentsService;
exports.AppointmentsService = AppointmentsService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService,
        slot_lock_service_1.SlotLockService,
        queue_service_1.NotificationQueueService,
        audit_service_1.AuditService])
], AppointmentsService);
//# sourceMappingURL=appointments.service.js.map