import { Test, TestingModule } from '@nestjs/testing';
import { AppointmentsService } from './appointments.service';
import { PrismaService } from '../../prisma/prisma.service';
import { SlotLockService } from '../../common/locks/slot-lock.service';
import { NotificationQueueService } from '../notifications/queue.service';
import { AuditService } from '../audit/audit.service';
import { ConflictException, UnprocessableEntityException } from '@nestjs/common';

describe('AppointmentsService', () => {
  let service: AppointmentsService;
  let prisma: any;
  let slotLock: Partial<SlotLockService>;
  let notifications: Partial<NotificationQueueService>;
  let audit: Partial<AuditService>;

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

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AppointmentsService,
        { provide: PrismaService, useValue: prisma },
        { provide: SlotLockService, useValue: slotLock },
        { provide: NotificationQueueService, useValue: notifications },
        { provide: AuditService, useValue: audit },
      ],
    }).compile();

    service = module.get<AppointmentsService>(AppointmentsService);
  });

  describe('Double-Booking Prevention & Concurrency', () => {
    it('should reject booking with 409 Conflict if slot is actively locked by another request', async () => {
      prisma.patient.findUnique.mockResolvedValue({ id: 'p1', userId: 'u1' });
      prisma.doctor.findUnique.mockResolvedValue({ id: 'd1', name: 'Dr. Test' });

      // Lock acquisition returns null (simulating concurrent user already acquiring lock)
      (slotLock.acquireLock as jest.Mock).mockResolvedValue(null);

      const futureDate = new Date(Date.now() + 86400000).toISOString();

      await expect(
        service.bookAppointment('u1', { doctorId: 'd1', startAt: futureDate }),
      ).rejects.toThrow(ConflictException);
    });

    it('should reject booking with 409 Conflict if slot is already reserved in DB', async () => {
      prisma.patient.findUnique.mockResolvedValue({ id: 'p1', userId: 'u1' });
      prisma.doctor.findUnique.mockResolvedValue({ id: 'd1', name: 'Dr. Test' });
      (slotLock.acquireLock as jest.Mock).mockResolvedValue('token-123');

      // Database has existing active appointment
      prisma.appointment.findFirst.mockResolvedValue({
        id: 'existing-appt',
        status: 'BOOKED',
      });

      const futureDate = new Date(Date.now() + 86400000).toISOString();

      await expect(
        service.bookAppointment('u1', { doctorId: 'd1', startAt: futureDate }),
      ).rejects.toThrow(ConflictException);

      // Lock must be released even when DB transaction fails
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

      await expect(
        service.cancelAppointment('u1', 'PATIENT', 'appt-1', { reason: 'Late cancellation' }),
      ).rejects.toThrow(UnprocessableEntityException);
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

      await expect(
        service.updateStatus('doc-u1', 'DOCTOR', 'appt-completed', { status: 'CONFIRMED' }),
      ).rejects.toThrow(UnprocessableEntityException);
    });
  });
});
