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
exports.SlotGeneratorService = void 0;
const common_1 = require("@nestjs/common");
const prisma_service_1 = require("../../prisma/prisma.service");
let SlotGeneratorService = class SlotGeneratorService {
    constructor(prisma) {
        this.prisma = prisma;
    }
    async getAvailableSlots(doctorId, dateStr) {
        const doctor = await this.prisma.doctor.findUnique({
            where: { id: doctorId },
            include: {
                rules: true,
                exceptions: true,
            },
        });
        if (!doctor) {
            throw new common_1.NotFoundException({
                code: 'DOCTOR_NOT_FOUND',
                message: 'Doctor not found',
            });
        }
        const [year, month, day] = dateStr.split('-').map(Number);
        const targetDate = new Date(Date.UTC(year, month - 1, day, 0, 0, 0, 0));
        const weekday = targetDate.getUTCDay();
        const exception = doctor.exceptions.find((ex) => {
            const exDate = new Date(ex.date);
            return (exDate.getUTCFullYear() === year &&
                exDate.getUTCMonth() === month - 1 &&
                exDate.getUTCDate() === day);
        });
        if (exception && exception.isBlocked) {
            return [];
        }
        let startTimeStr = '09:00';
        let endTimeStr = '17:00';
        let slotMinutes = 30;
        if (exception && !exception.isBlocked && exception.startTime && exception.endTime) {
            startTimeStr = exception.startTime;
            endTimeStr = exception.endTime;
        }
        else {
            const rule = doctor.rules.find((r) => r.weekday === weekday);
            if (!rule) {
                return [];
            }
            startTimeStr = rule.startTime;
            endTimeStr = rule.endTime;
            slotMinutes = rule.slotMinutes || 30;
        }
        const [startH, startM] = startTimeStr.split(':').map(Number);
        const [endH, endM] = endTimeStr.split(':').map(Number);
        const dayStartMinutes = startH * 60 + startM;
        const dayEndMinutes = endH * 60 + endM;
        const dayStartUtc = new Date(Date.UTC(year, month - 1, day, 0, 0, 0, 0));
        const dayEndUtc = new Date(Date.UTC(year, month - 1, day, 23, 59, 59, 999));
        const bookedAppointments = await this.prisma.appointment.findMany({
            where: {
                doctorId,
                startAt: { gte: dayStartUtc, lte: dayEndUtc },
                status: { not: 'CANCELLED' },
            },
        });
        const bookedStarts = new Set(bookedAppointments.map((a) => a.startAt.toISOString()));
        const slots = [];
        const nowIso = new Date().toISOString();
        for (let currentMin = dayStartMinutes; currentMin + slotMinutes <= dayEndMinutes; currentMin += slotMinutes) {
            const slotH = Math.floor(currentMin / 60);
            const slotM = currentMin % 60;
            const slotStart = new Date(Date.UTC(year, month - 1, day, slotH, slotM, 0, 0));
            const slotEnd = new Date(slotStart.getTime() + slotMinutes * 60 * 1000);
            const startIso = slotStart.toISOString();
            const endIso = slotEnd.toISOString();
            const isBooked = bookedStarts.has(startIso);
            const isPast = startIso <= nowIso;
            slots.push({
                startAt: startIso,
                endAt: endIso,
                available: !isBooked && !isPast,
            });
        }
        return slots;
    }
};
exports.SlotGeneratorService = SlotGeneratorService;
exports.SlotGeneratorService = SlotGeneratorService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService])
], SlotGeneratorService);
//# sourceMappingURL=slot-generator.service.js.map