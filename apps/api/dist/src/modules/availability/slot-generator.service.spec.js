"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const testing_1 = require("@nestjs/testing");
const slot_generator_service_1 = require("./slot-generator.service");
const prisma_service_1 = require("../../prisma/prisma.service");
describe('SlotGeneratorService', () => {
    let service;
    let prisma;
    beforeEach(async () => {
        prisma = {
            doctor: {
                findUnique: jest.fn(),
            },
            appointment: {
                findMany: jest.fn(),
            },
        };
        const module = await testing_1.Test.createTestingModule({
            providers: [
                slot_generator_service_1.SlotGeneratorService,
                { provide: prisma_service_1.PrismaService, useValue: prisma },
            ],
        }).compile();
        service = module.get(slot_generator_service_1.SlotGeneratorService);
    });
    it('should generate available 30-minute slots based on weekly rules', async () => {
        prisma.doctor.findUnique.mockResolvedValue({
            id: 'doc-1',
            rules: [
                { weekday: 1, startTime: '09:00', endTime: '11:00', slotMinutes: 30 },
            ],
            exceptions: [],
        });
        prisma.appointment.findMany.mockResolvedValue([]);
        const slots = await service.getAvailableSlots('doc-1', '2026-10-12');
        expect(slots).toHaveLength(4);
        expect(slots[0].startAt).toContain('09:00:00.000Z');
        expect(slots[0].endAt).toContain('09:30:00.000Z');
        expect(slots[0].available).toBe(true);
    });
    it('should return empty array if doctor has a blocked leave exception', async () => {
        prisma.doctor.findUnique.mockResolvedValue({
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
        prisma.doctor.findUnique.mockResolvedValue({
            id: 'doc-1',
            rules: [
                { weekday: 1, startTime: '09:00', endTime: '10:00', slotMinutes: 30 },
            ],
            exceptions: [],
        });
        prisma.appointment.findMany.mockResolvedValue([
            {
                startAt: new Date('2026-10-12T09:00:00.000Z'),
                endAt: new Date('2026-10-12T09:30:00.000Z'),
                status: 'BOOKED',
            },
        ]);
        const slots = await service.getAvailableSlots('doc-1', '2026-10-12');
        expect(slots).toHaveLength(2);
        expect(slots[0].startAt).toBe('2026-10-12T09:00:00.000Z');
        expect(slots[0].available).toBe(false);
        expect(slots[1].startAt).toBe('2026-10-12T09:30:00.000Z');
        expect(slots[1].available).toBe(true);
    });
});
//# sourceMappingURL=slot-generator.service.spec.js.map