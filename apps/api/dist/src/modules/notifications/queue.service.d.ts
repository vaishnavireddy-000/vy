import { OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
export interface ReminderJobData {
    appointmentId: string;
    userId: string;
    type: 'REMINDER_24H' | 'REMINDER_1H' | 'BOOKING_CONFIRMATION' | 'CANCELLED';
    channel: 'EMAIL' | 'SMS';
    message: string;
    scheduledFor: string;
}
export declare class NotificationQueueService implements OnModuleInit, OnModuleDestroy {
    private readonly prisma;
    private readonly logger;
    private queue;
    private worker;
    private testClient;
    private inMemoryTimeouts;
    constructor(prisma: PrismaService);
    onModuleInit(): Promise<void>;
    onModuleDestroy(): Promise<void>;
    scheduleAppointmentReminders(appointmentId: string, userId: string, doctorName: string, startAt: Date): Promise<void>;
    cancelAppointmentReminders(appointmentId: string): Promise<void>;
    private enqueueReminder;
    private processJob;
    dispatchNotification(data: ReminderJobData): Promise<void>;
}
