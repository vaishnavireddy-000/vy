import { PrismaService } from '../../prisma/prisma.service';
import { DoctorQueryDto, UpdateDoctorDto } from './dto/doctor-query.dto';
import { SlotGeneratorService } from '../availability/slot-generator.service';
export declare class DoctorsService {
    private readonly prisma;
    private readonly slotGenerator;
    constructor(prisma: PrismaService, slotGenerator: SlotGeneratorService);
    searchDoctors(query: DoctorQueryDto): Promise<{
        doctors: ({
            rules: {
                weekday: number;
                startTime: string;
                endTime: string;
                slotMinutes: number;
            }[];
        } & {
            id: string;
            createdAt: Date;
            name: string;
            specialization: string;
            qualifications: string;
            experienceYears: number;
            licenseNo: string;
            fee: number;
            clinicAddress: string;
            verified: boolean;
            userId: string;
        })[];
        total: number;
        page: number;
        limit: number;
        totalPages: number;
    }>;
    getDoctorById(id: string): Promise<{
        rules: {
            id: string;
            doctorId: string;
            weekday: number;
            startTime: string;
            endTime: string;
            slotMinutes: number;
        }[];
        exceptions: {
            id: string;
            doctorId: string;
            startTime: string | null;
            endTime: string | null;
            date: Date;
            isBlocked: boolean;
        }[];
    } & {
        id: string;
        createdAt: Date;
        name: string;
        specialization: string;
        qualifications: string;
        experienceYears: number;
        licenseNo: string;
        fee: number;
        clinicAddress: string;
        verified: boolean;
        userId: string;
    }>;
    getDoctorSlots(id: string, date: string): Promise<import("../availability/slot-generator.service").GeneratedSlot[]>;
    updateDoctorProfile(userId: string, dto: UpdateDoctorDto): Promise<{
        id: string;
        createdAt: Date;
        name: string;
        specialization: string;
        qualifications: string;
        experienceYears: number;
        licenseNo: string;
        fee: number;
        clinicAddress: string;
        verified: boolean;
        userId: string;
    }>;
    getDoctorCalendar(userId: string, from?: string, to?: string): Promise<{
        appointments: ({
            patient: {
                id: string;
                name: string;
                gender: string;
                bloodGroup: string;
                emergencyContact: string;
            };
        } & {
            id: string;
            patientId: string;
            doctorId: string;
            startAt: Date;
            endAt: Date;
            status: string;
            reason: string | null;
            cancelledBy: string | null;
            cancelReason: string | null;
            createdAt: Date;
            updatedAt: Date;
        })[];
    }>;
}
