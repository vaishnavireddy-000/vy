import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

export interface GeneratedSlot {
  startAt: string; // UTC ISO string
  endAt: string;   // UTC ISO string
  available: boolean;
}

@Injectable()
export class SlotGeneratorService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Generates all consultation slots for a doctor on a specific date (YYYY-MM-DD)
   * Formula: (Weekly Rules + Date Exceptions) - Booked Appointments = Available Slots
   */
  async getAvailableSlots(doctorId: string, dateStr: string): Promise<GeneratedSlot[]> {
    const doctor = await this.prisma.doctor.findUnique({
      where: { id: doctorId },
      include: {
        rules: true,
        exceptions: true,
      },
    });

    if (!doctor) {
      throw new NotFoundException({
        code: 'DOCTOR_NOT_FOUND',
        message: 'Doctor not found',
      });
    }

    // Parse target date (YYYY-MM-DD)
    const [year, month, day] = dateStr.split('-').map(Number);
    const targetDate = new Date(Date.UTC(year, month - 1, day, 0, 0, 0, 0));
    const weekday = targetDate.getUTCDay(); // 0 (Sun) - 6 (Sat)

    // Check if there is an exception for this exact calendar date
    const exception = doctor.exceptions.find((ex) => {
      const exDate = new Date(ex.date);
      return (
        exDate.getUTCFullYear() === year &&
        exDate.getUTCMonth() === month - 1 &&
        exDate.getUTCDate() === day
      );
    });

    if (exception && exception.isBlocked) {
      // Doctor is on leave or blocked for the entire day
      return [];
    }

    // Determine working hours
    let startTimeStr = '09:00';
    let endTimeStr = '17:00';
    let slotMinutes = 30;

    if (exception && !exception.isBlocked && exception.startTime && exception.endTime) {
      // Exception provides custom hours override
      startTimeStr = exception.startTime;
      endTimeStr = exception.endTime;
    } else {
      // Lookup weekly recurring rule
      const rule = doctor.rules.find((r) => r.weekday === weekday);
      if (!rule) {
        // Doctor does not work on this weekday
        return [];
      }
      startTimeStr = rule.startTime;
      endTimeStr = rule.endTime;
      slotMinutes = rule.slotMinutes || 30;
    }

    // Parse start and end hours
    const [startH, startM] = startTimeStr.split(':').map(Number);
    const [endH, endM] = endTimeStr.split(':').map(Number);

    const dayStartMinutes = startH * 60 + startM;
    const dayEndMinutes = endH * 60 + endM;

    // Fetch existing active (non-cancelled) appointments on this day
    const dayStartUtc = new Date(Date.UTC(year, month - 1, day, 0, 0, 0, 0));
    const dayEndUtc = new Date(Date.UTC(year, month - 1, day, 23, 59, 59, 999));

    const bookedAppointments = await this.prisma.appointment.findMany({
      where: {
        doctorId,
        startAt: { gte: dayStartUtc, lte: dayEndUtc },
        status: { not: 'CANCELLED' },
      },
    });

    const bookedStarts = new Set(
      bookedAppointments.map((a) => a.startAt.toISOString()),
    );

    const slots: GeneratedSlot[] = [];
    const nowIso = new Date().toISOString();

    for (let currentMin = dayStartMinutes; currentMin + slotMinutes <= dayEndMinutes; currentMin += slotMinutes) {
      const slotH = Math.floor(currentMin / 60);
      const slotM = currentMin % 60;

      const slotStart = new Date(Date.UTC(year, month - 1, day, slotH, slotM, 0, 0));
      const slotEnd = new Date(slotStart.getTime() + slotMinutes * 60 * 1000);

      const startIso = slotStart.toISOString();
      const endIso = slotEnd.toISOString();

      // Unavailable if already booked or if slot is in the past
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
}
