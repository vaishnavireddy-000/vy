import { Injectable, Logger, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { Queue, Worker } from 'bullmq';
import Redis from 'ioredis';
import { PrismaService } from '../../prisma/prisma.service';

export interface ReminderJobData {
  appointmentId: string;
  userId: string;
  type: 'REMINDER_24H' | 'REMINDER_1H' | 'BOOKING_CONFIRMATION' | 'CANCELLED';
  channel: 'EMAIL' | 'SMS';
  message: string;
  scheduledFor: string;
}

@Injectable()
export class NotificationQueueService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(NotificationQueueService.name);
  private queue: Queue | null = null;
  private worker: Worker | null = null;
  private testClient: Redis | null = null;
  private inMemoryTimeouts = new Map<string, NodeJS.Timeout>();

  constructor(private readonly prisma: PrismaService) {}

  async onModuleInit() {
    const host = process.env.REDIS_HOST || 'localhost';
    const port = parseInt(process.env.REDIS_PORT || '6379', 10);

    try {
      this.testClient = new Redis({
        host,
        port,
        connectTimeout: 800,
        maxRetriesPerRequest: 0,
        retryStrategy: () => null,
        lazyConnect: true,
      });

      await this.testClient.connect();
      await this.testClient.ping();

      // Redis is alive, create BullMQ Queue & Worker
      this.queue = new Queue('appointment-reminders', {
        connection: { host, port, maxRetriesPerRequest: null },
      });
      this.queue.on('error', (err) => {
        this.logger.debug(`BullMQ Queue event: ${err.message}`);
      });

      this.worker = new Worker(
        'appointment-reminders',
        async (job) => {
          await this.processJob(job.data as ReminderJobData);
        },
        {
          connection: { host, port, maxRetriesPerRequest: null },
        },
      );
      this.worker.on('error', (err) => {
        this.logger.debug(`BullMQ Worker event: ${err.message}`);
      });
      this.worker.on('completed', (job) => {
        this.logger.log(`Reminder job completed: ${job.id}`);
      });

      this.logger.log('BullMQ reminder queue active with Redis');
    } catch (err) {
      this.logger.log(`Standalone Redis not detected (${err.message}). Using In-Memory Reminder Scheduler.`);
      if (this.testClient) {
        try { this.testClient.disconnect(); } catch (e) {}
      }
      this.queue = null;
      this.worker = null;
    }
  }

  async onModuleDestroy() {
    for (const timeout of this.inMemoryTimeouts.values()) {
      clearTimeout(timeout);
    }
    this.inMemoryTimeouts.clear();

    if (this.worker) {
      try { await this.worker.close(); } catch (e) {}
    }
    if (this.queue) {
      try { await this.queue.close(); } catch (e) {}
    }
    if (this.testClient) {
      try { this.testClient.disconnect(); } catch (e) {}
    }
  }

  async scheduleAppointmentReminders(
    appointmentId: string,
    userId: string,
    doctorName: string,
    startAt: Date,
  ) {
    const now = Date.now();
    const startTime = startAt.getTime();

    // 1. Immediate Booking Confirmation
    await this.dispatchNotification({
      appointmentId,
      userId,
      type: 'BOOKING_CONFIRMATION',
      channel: 'EMAIL',
      message: `Your appointment with Dr. ${doctorName} is confirmed for ${startAt.toUTCString()}.`,
      scheduledFor: new Date().toISOString(),
    });

    // 2. 24 Hours Before Reminder
    const time24h = startTime - 24 * 60 * 60 * 1000;
    const delay24h = time24h - now;
    if (delay24h > 0) {
      await this.enqueueReminder(
        `${appointmentId}_24h`,
        {
          appointmentId,
          userId,
          type: 'REMINDER_24H',
          channel: 'EMAIL',
          message: `Reminder: You have an appointment with Dr. ${doctorName} tomorrow at ${startAt.toUTCString()}.`,
          scheduledFor: new Date(time24h).toISOString(),
        },
        delay24h,
      );
    }

    // 3. 1 Hour Before Reminder
    const time1h = startTime - 60 * 60 * 1000;
    const delay1h = time1h - now;
    if (delay1h > 0) {
      await this.enqueueReminder(
        `${appointmentId}_1h`,
        {
          appointmentId,
          userId,
          type: 'REMINDER_1H',
          channel: 'SMS',
          message: `Reminder: Your appointment with Dr. ${doctorName} begins in 1 hour (${startAt.toUTCString()}).`,
          scheduledFor: new Date(time1h).toISOString(),
        },
        delay1h,
      );
    }
  }

  async cancelAppointmentReminders(appointmentId: string) {
    if (this.queue) {
      try {
        const job24 = await this.queue.getJob(`${appointmentId}_24h`);
        if (job24) await job24.remove();

        const job1 = await this.queue.getJob(`${appointmentId}_1h`);
        if (job1) await job1.remove();
      } catch (err) {
        this.logger.debug(`Could not remove BullMQ jobs: ${err.message}`);
      }
    }

    const t24 = this.inMemoryTimeouts.get(`${appointmentId}_24h`);
    if (t24) {
      clearTimeout(t24);
      this.inMemoryTimeouts.delete(`${appointmentId}_24h`);
    }

    const t1 = this.inMemoryTimeouts.get(`${appointmentId}_1h`);
    if (t1) {
      clearTimeout(t1);
      this.inMemoryTimeouts.delete(`${appointmentId}_1h`);
    }
  }

  private async enqueueReminder(jobId: string, data: ReminderJobData, delayMs: number) {
    if (this.queue) {
      try {
        await this.queue.add('send-reminder', data, {
          jobId,
          delay: delayMs,
          attempts: 3,
          backoff: { type: 'exponential', delay: 5000 },
          removeOnComplete: true,
        });
        return;
      } catch (err) {
        this.logger.warn(`BullMQ add failed: ${err.message}. Using In-Memory timeout.`);
      }
    }

    const timeout = setTimeout(async () => {
      await this.processJob(data);
      this.inMemoryTimeouts.delete(jobId);
    }, Math.min(delayMs, 2147483647));

    this.inMemoryTimeouts.set(jobId, timeout);
  }

  private async processJob(data: ReminderJobData) {
    try {
      const appt = await this.prisma.appointment.findUnique({
        where: { id: data.appointmentId },
      });

      if (!appt || appt.status === 'CANCELLED' || appt.status === 'COMPLETED') {
        return;
      }

      await this.dispatchNotification(data);
    } catch (err) {
      this.logger.error(`Error processing reminder job for appt ${data.appointmentId}: ${err.message}`);
    }
  }

  async dispatchNotification(data: ReminderJobData) {
    try {
      await this.prisma.notification.create({
        data: {
          userId: data.userId,
          type: data.type,
          channel: data.channel,
          payload: JSON.stringify({ message: data.message, appointmentId: data.appointmentId }),
          scheduledFor: new Date(data.scheduledFor),
          sentAt: new Date(),
          status: 'SENT',
        },
      });

      this.logger.log(`[NOTIFICATION] ${data.channel} -> User ${data.userId}: "${data.message}"`);
    } catch (err) {
      this.logger.error(`Failed to record notification: ${err.message}`);
    }
  }
}
