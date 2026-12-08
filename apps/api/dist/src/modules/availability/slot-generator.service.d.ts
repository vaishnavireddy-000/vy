import { PrismaService } from '../../prisma/prisma.service';
export interface GeneratedSlot {
    startAt: string;
    endAt: string;
    available: boolean;
}
export declare class SlotGeneratorService {
    private readonly prisma;
    constructor(prisma: PrismaService);
    getAvailableSlots(doctorId: string, dateStr: string): Promise<GeneratedSlot[]>;
}
