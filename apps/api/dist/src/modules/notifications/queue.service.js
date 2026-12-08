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
var NotificationQueueService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.NotificationQueueService = void 0;
const common_1 = require("@nestjs/common");
const bullmq_1 = require("bullmq");
const ioredis_1 = require("ioredis");
const prisma_service_1 = require("../../prisma/prisma.service");
let NotificationQueueService = NotificationQueueService_1 = class NotificationQueueService {
    constructor(prisma) {
        this.prisma = prisma;
        this.logger = new common_1.Logger(NotificationQueueService_1.name);
        this.queue = null;
        this.worker = null;
        this.testClient = null;
        this.inMemoryTimeouts = new Map();
    }
    async onModuleInit() {
        const host = process.env.REDIS_HOST || 'localhost';
        const port = parseInt(process.env.REDIS_PORT || '6379', 10);
        try {
            this.testClient = new ioredis_1.default({
                host,
                port,
                connectTimeout: 800,
                maxRetriesPerRequest: 0,
                retryStrategy: () => null,
                lazyConnect: true,
            });
            await this.testClient.connect();
            await this.testClient.ping();
            this.queue = new bullmq_1.Queue('appointment-reminders', {
                connection: { host, port, maxRetriesPerRequest: null },
            });
            this.queue.on('error', (err) => {
                this.logger.debug(`BullMQ Queue event: ${err.message}`);
            });
            this.worker = new bullmq_1.Worker('appointment-reminders', async (job) => {
                await this.processJob(job.data);
            }, {
                connection: { host, port, maxRetriesPerRequest: null },
            });
            this.worker.on('error', (err) => {
                this.logger.debug(`BullMQ Worker event: ${err.message}`);
            });
            this.worker.on('completed', (job) => {
                this.logger.log(`Reminder job completed: ${job.id}`);
            });
            this.logger.log('BullMQ reminder queue active with Redis');
        }
        catch (err) {
            this.logger.log(`Standalone Redis not detected (${err.message}). Using In-Memory Reminder Scheduler.`);
            if (this.testClient) {
                try {
                    this.testClient.disconnect();
                }
                catch (e) { }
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
            try {
                await this.worker.close();
            }
            catch (e) { }
        }
        if (this.queue) {
            try {
                await this.queue.close();
            }
            catch (e) { }
        }
        if (this.testClient) {
            try {
                this.testClient.disconnect();
            }
            catch (e) { }
        }
    }
    async scheduleAppointmentReminders(appointmentId, userId, doctorName, startAt) {
        const now = Date.now();
        const startTime = startAt.getTime();
        await this.dispatchNotification({
            appointmentId,
            userId,
            type: 'BOOKING_CONFIRMATION',
            channel: 'EMAIL',
            message: `Your appointment with Dr. ${doctorName} is confirmed for ${startAt.toUTCString()}.`,
            scheduledFor: new Date().toISOString(),
        });
        const time24h = startTime - 24 * 60 * 60 * 1000;
        const delay24h = time24h - now;
        if (delay24h > 0) {
            await this.enqueueReminder(`${appointmentId}_24h`, {
                appointmentId,
                userId,
                type: 'REMINDER_24H',
                channel: 'EMAIL',
                message: `Reminder: You have an appointment with Dr. ${doctorName} tomorrow at ${startAt.toUTCString()}.`,
                scheduledFor: new Date(time24h).toISOString(),
            }, delay24h);
        }
        const time1h = startTime - 60 * 60 * 1000;
        const delay1h = time1h - now;
        if (delay1h > 0) {
            await this.enqueueReminder(`${appointmentId}_1h`, {
                appointmentId,
                userId,
                type: 'REMINDER_1H',
                channel: 'SMS',
                message: `Reminder: Your appointment with Dr. ${doctorName} begins in 1 hour (${startAt.toUTCString()}).`,
                scheduledFor: new Date(time1h).toISOString(),
            }, delay1h);
        }
    }
    async cancelAppointmentReminders(appointmentId) {
        if (this.queue) {
            try {
                const job24 = await this.queue.getJob(`${appointmentId}_24h`);
                if (job24)
                    await job24.remove();
                const job1 = await this.queue.getJob(`${appointmentId}_1h`);
                if (job1)
                    await job1.remove();
            }
            catch (err) {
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
    async enqueueReminder(jobId, data, delayMs) {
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
            }
            catch (err) {
                this.logger.warn(`BullMQ add failed: ${err.message}. Using In-Memory timeout.`);
            }
        }
        const timeout = setTimeout(async () => {
            await this.processJob(data);
            this.inMemoryTimeouts.delete(jobId);
        }, Math.min(delayMs, 2147483647));
        this.inMemoryTimeouts.set(jobId, timeout);
    }
    async processJob(data) {
        try {
            const appt = await this.prisma.appointment.findUnique({
                where: { id: data.appointmentId },
            });
            if (!appt || appt.status === 'CANCELLED' || appt.status === 'COMPLETED') {
                return;
            }
            await this.dispatchNotification(data);
        }
        catch (err) {
            this.logger.error(`Error processing reminder job for appt ${data.appointmentId}: ${err.message}`);
        }
    }
    async dispatchNotification(data) {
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
        }
        catch (err) {
            this.logger.error(`Failed to record notification: ${err.message}`);
        }
    }
};
exports.NotificationQueueService = NotificationQueueService;
exports.NotificationQueueService = NotificationQueueService = NotificationQueueService_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService])
], NotificationQueueService);
//# sourceMappingURL=queue.service.js.map