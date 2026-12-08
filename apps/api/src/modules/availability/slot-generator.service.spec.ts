import { Test, TestingModule } from '@nestjs/testing';
import { SlotGeneratorService } from './slot-generator.service';
import { PrismaService } from '../../prisma/prisma.service';

describe('SlotGeneratorService', () => {
  let service: SlotGeneratorService;
  let prisma: Partial<PrismaService>;

  beforeEach(async () => {
    prisma = {
      doctor: {
        findUnique: jest.fn(),
      } as any,
      appointment: {
        findMany: jest.fn(),
      } as any,
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SlotGeneratorService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    service = module.get<SlotGeneratorService>(SlotGeneratorService);
  });

  it('should generate available 30-minute slots based on weekly rules', async () => {
    // 2026-10-12 is a Monday (weekday 1)
    (prisma.doctor!.findUnique as jest.Mock).mockResolvedValue({
      id: 'doc-1',
      rules: [
        { weekday: 1, startTime: '09:00', endTime: '11:00', slotMinutes: 30 },
      ],
      exceptions: [],
    });

    (prisma.appointment!.findMany as jest.Mock).mockResolvedValue([]);

    const slots = await service.getAvailableSlots('doc-1', '2026-10-12');

    // 09:00 - 11:00 with 30-min intervals should yield 4 slots (09:00, 09:30, 10:00, 10:30)
    expect(slots).toHaveLength(4);
    expect(slots[0].startAt).toContain('09:00:00.000Z');
    expect(slots[0].endAt).toContain('09:30:00.000Z');
    expect(slots[0].available).toBe(true);
  });

  it('should return empty array if doctor has a blocked leave exception', async () => {
    (prisma.doctor!.findUnique as jest.Mock).mockResolvedValue({
      id: 'doc-1',
      rules: [
        { weekday: 1, startTime: '09:00', endTime: '17:00', slotMinutes: 30 },
      ],
      exceptions: [
        { date: new Date('2026-10-12T00:00:00.000Z'), isBlocked: true },
      ],
    });

    const slots = await service.getAvailableSlots('doc-1', '2026-10-12');
    expect(slots).toEqual([]);
  });

  it('should subtract booked appointments and mark those slots unavailable', async () => {
    (prisma.doctor!.findUnique as jest.Mock).mockResolvedValue({
      id: 'doc-1',
      rules: [
        { weekday: 1, startTime: '09:00', endTime: '10:00', slotMinutes: 30 },
      ],
      exceptions: [],
    });

    // Appointment booked at 09:00 UTC
    (prisma.appointment!.findMany as jest.Mock).mockResolvedValue([
      {
        startAt: new Date('2026-10-12T09:00:00.000Z'),
        endAt: new Date('2026-10-12T09:30:00.000Z'),
        status: 'BOOKED',
      },
    ]);

    const slots = await service.getAvailableSlots('doc-1', '2026-10-12');
    expect(slots).toHaveLength(2);
    expect(slots[0].startAt).toBe('2026-10-12T09:00:00.000Z');
    expect(slots[0].available).toBe(false); // Booked!
    expect(slots[1].startAt).toBe('2026-10-12T09:30:00.000Z');
    expect(slots[1].available).toBe(true);  // Free!
  });
});
