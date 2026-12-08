import { PrismaService } from '../../prisma/prisma.service';
import { SlotLockService } from '../../common/locks/slot-lock.service';
import { NotificationQueueService } from '../notifications/queue.service';
import { AuditService } from '../audit/audit.service';
import { BookAppointmentDto, RescheduleAppointmentDto, CancelAppointmentDto, UpdateStatusDto, QueryAppointmentDto } from './dto/appointments.dto';
export declare class AppointmentsService {
    private readonly prisma;
    private readonly slotLockService;
    private readonly notificationService;
    private readonly auditService;
    private readonly cutoffHours;
    constructor(prisma: PrismaService, slotLockService: SlotLockService, notificationService: NotificationQueueService, auditService: AuditService);
    bookAppointment(userId: string, dto: BookAppointmentDto): Promise<{
        patient: {
            id: string;
            name: string;
        };
        doctor: {
            id: string;
            name: string;
            specialization: string;
            fee: number;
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
    }>;
    rescheduleAppointment(userId: string, userRole: string, appointmentId: string, dto: RescheduleAppointmentDto): Promise<{
        patient: {
            id: string;
            createdAt: Date;
            name: string;
            userId: string;
            dob: Date | null;
            gender: string | null;
            address: string | null;
            bloodGroup: string | null;
            emergencyContact: string | null;
        };
        doctor: {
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
    }>;
    cancelAppointment(userId: string, userRole: string, appointmentId: string, dto: CancelAppointmentDto): Promise<{
        patient: {
            id: string;
            createdAt: Date;
            name: string;
            userId: string;
            dob: Date | null;
            gender: string | null;
            address: string | null;
            bloodGroup: string | null;
            emergencyContact: string | null;
        };
        doctor: {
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
    }>;
    updateStatus(userId: string, userRole: string, appointmentId: string, dto: UpdateStatusDto): Promise<{
        patient: {
            id: string;
            createdAt: Date;
            name: string;
            userId: string;
            dob: Date | null;
            gender: string | null;
            address: string | null;
            bloodGroup: string | null;
            emergencyContact: string | null;
        };
        doctor: {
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
    }>;
    getAppointments(user: any, query: QueryAppointmentDto): Promise<{
        items: ({
            patient: {
                id: string;
                name: string;
                user: {
                    email: string;
                    phone: string;
                };
                gender: string;
                bloodGroup: string;
                emergencyContact: string;
            };
            doctor: {
                id: string;
                name: string;
                specialization: string;
                fee: number;
                clinicAddress: string;
            };
            medicalRecord: {
                id: string;
                patientId: string;
                doctorId: string;
                createdAt: Date;
                diagnosis: string;
                notes: string;
                attachments: string | null;
                appointmentId: string;
            };
            prescription: {
                id: string;
                patientId: string;
                doctorId: string;
                createdAt: Date;
                appointmentId: string;
                medicines: string;
                instructions: string | null;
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
        total: number;
        page: number;
        limit: number;
        totalPages: number;
    }>;
    getAppointmentById(id: string, user: any): Promise<{
        patient: {
            id: string;
            createdAt: Date;
            name: string;
            userId: string;
            dob: Date | null;
            gender: string | null;
            address: string | null;
            bloodGroup: string | null;
            emergencyContact: string | null;
        };
        doctor: {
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
        };
        medicalRecord: {
            id: string;
            patientId: string;
            doctorId: string;
            createdAt: Date;
            diagnosis: string;
            notes: string;
            attachments: string | null;
            appointmentId: string;
        };
        prescription: {
            id: string;
            patientId: string;
            doctorId: string;
            createdAt: Date;
            appointmentId: string;
            medicines: string;
            instructions: string | null;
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
    }>;
}
