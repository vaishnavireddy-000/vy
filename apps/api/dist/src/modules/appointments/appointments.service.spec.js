"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const testing_1 = require("@nestjs/testing");
const appointments_service_1 = require("./appointments.service");
const prisma_service_1 = require("../../prisma/prisma.service");
const slot_lock_service_1 = require("../../common/locks/slot-lock.service");
const queue_service_1 = require("../notifications/queue.service");
const audit_service_1 = require("../audit/audit.service");
const common_1 = require("@nestjs/common");
describe('AppointmentsService', () => {
    let service;
    let prisma;
    let slotLock;
    let notifications;
    let audit;
    beforeEach(async () => {
        prisma = {
            patient: { findUnique: jest.fn() },
            doctor: { findUnique: jest.fn() },
            appointment: {
                findUnique: jest.fn(),
                findFirst: jest.fn(),
                create: jest.fn(),
                update: jest.fn(),
            },
            $transaction: jest.fn((cb) => cb(prisma)),
        };
        slotLock = {
            acquireLock: jest.fn().mockResolvedValue('test-lock-token'),
            releaseLock: jest.fn().mockResolvedValue(true),
        };
        notifications = {
            scheduleAppointmentReminders: jest.fn().mockResolvedValue(undefined),
            cancelAppointmentReminders: jest.fn().mockResolvedValue(undefined),
            dispatchNotification: jest.fn().mockResolvedValue(undefined),
        };
        audit = {
            log: jest.fn().mockResolvedValue(undefined),
        };
        const module = await testing_1.Test.createTestingModule({
            providers: [
                appointments_service_1.AppointmentsService,
                { provide: prisma_service_1.PrismaService, useValue: prisma },
                { provide: slot_lock_service_1.SlotLockService, useValue: slotLock },
                { provide: queue_service_1.NotificationQueueService, useValue: notifications },
                { provide: audit_service_1.AuditService, useValue: audit },
            ],
        }).compile();
        service = module.get(appointments_service_1.AppointmentsService);
    });
    describe('Double-Booking Prevention & Concurrency', () => {
        it('should reject booking with 409 Conflict if slot is actively locked by another request', async () => {
            prisma.patient.findUnique.mockResolvedValue({ id: 'p1', userId: 'u1' });
            prisma.doctor.findUnique.mockResolvedValue({ id: 'd1', name: 'Dr. Test' });
            slotLock.acquireLock.mockResolvedValue(null);
            const futureDate = new Date(Date.now() + 86400000).toISOString();
            await expect(service.bookAppointment('u1', { doctorId: 'd1', startAt: futureDate })).rejects.toThrow(common_1.ConflictException);
        });
        it('should reject booking with 409 Conflict if slot is already reserved in DB', async () => {
            prisma.patient.findUnique.mockResolvedValue({ id: 'p1', userId: 'u1' });
            prisma.doctor.findUnique.mockResolvedValue({ id: 'd1', name: 'Dr. Test' });
            slotLock.acquireLock.mockResolvedValue('token-123');
            prisma.appointment.findFirst.mockResolvedValue({
                id: 'existing-appt',
                status: 'BOOKED',
            });
            const futureDate = new Date(Date.now() + 86400000).toISOString();
            await expect(service.bookAppointment('u1', { doctorId: 'd1', startAt: futureDate })).rejects.toThrow(common_1.ConflictException);
            expect(slotLock.releaseLock).toHaveBeenCalled();
        });
    });
    describe('Cancellation Cutoff & State Machine Rules', () => {
        it('should prevent patient from cancelling appointment within cutoff window (< 2 hours)', async () => {
            const oneHourFromNow = new Date(Date.now() + 60 * 60 * 1000);
            prisma.appointment.findUnique.mockResolvedValue({
                id: 'appt-1',
                patient: { userId: 'u1' },
                doctor: { name: 'Dr. Test' },
                startAt: oneHourFromNow,
                status: 'BOOKED',
            });
            await expect(service.cancelAppointment('u1', 'PATIENT', 'appt-1', { reason: 'Late cancellation' })).rejects.toThrow(common_1.UnprocessableEntityException);
        });
        it('should allow patient to cancel appointment well before cutoff (> 2 hours)', async () => {
            const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000);
            prisma.appointment.findUnique.mockResolvedValue({
                id: 'appt-1',
                patient: { userId: 'u1' },
                doctor: { name: 'Dr. Test' },
                startAt: tomorrow,
                status: 'BOOKED',
            });
            prisma.appointment.update.mockResolvedValue({
                id: 'appt-1',
                status: 'CANCELLED',
            });
            const result = await service.cancelAppointment('u1', 'PATIENT', 'appt-1', {
                reason: 'Change of plan',
            });
            expect(result.status).toBe('CANCELLED');
            expect(notifications.cancelAppointmentReminders).toHaveBeenCalledWith('appt-1');
        });
        it('should reject state transition from COMPLETED to any other status', async () => {
            prisma.appointment.findUnique.mockResolvedValue({
                id: 'appt-completed',
                doctor: { userId: 'doc-u1' },
                status: 'COMPLETED',
            });
            await expect(service.updateStatus('doc-u1', 'DOCTOR', 'appt-completed', { status: 'CONFIRMED' })).rejects.toThrow(common_1.UnprocessableEntityException);
        });
    });
});
//# sourceMappingURL=appointments.service.spec.js.map