import { AppointmentsService } from './appointments.service';
import { BookAppointmentDto, RescheduleAppointmentDto, CancelAppointmentDto, UpdateStatusDto, QueryAppointmentDto } from './dto/appointments.dto';
export declare class AppointmentsController {
    private readonly appointmentsService;
    constructor(appointmentsService: AppointmentsService);
    book(userId: string, dto: BookAppointmentDto): Promise<{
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
    findAll(user: any, query: QueryAppointmentDto): Promise<{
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
    findOne(user: any, id: string): Promise<{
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
    reschedule(user: any, id: string, dto: RescheduleAppointmentDto): Promise<{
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
    cancel(user: any, id: string, dto: CancelAppointmentDto): Promise<{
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
    updateStatus(user: any, id: string, dto: UpdateStatusDto): Promise<{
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
}
