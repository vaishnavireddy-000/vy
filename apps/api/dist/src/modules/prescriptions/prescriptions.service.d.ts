import { PrismaService } from '../../prisma/prisma.service';
import { CreatePrescriptionDto } from './dto/create-prescription.dto';
import { AuditService } from '../audit/audit.service';
export declare class PrescriptionsService {
    private readonly prisma;
    private readonly auditService;
    constructor(prisma: PrismaService, auditService: AuditService);
    createPrescription(userId: string, appointmentId: string, dto: CreatePrescriptionDto): Promise<{
        medicines: any;
        id: string;
        patientId: string;
        doctorId: string;
        createdAt: Date;
        appointmentId: string;
        instructions: string | null;
    }>;
    getPrescriptionByAppointment(user: any, appointmentId: string): Promise<{
        medicines: any;
        doctor: {
            name: string;
            specialization: string;
            clinicAddress: string;
        };
        patient: {
            name: string;
            gender: string;
            bloodGroup: string;
        };
        appointment: {
            startAt: Date;
        };
        id: string;
        patientId: string;
        doctorId: string;
        createdAt: Date;
        appointmentId: string;
        instructions: string | null;
    }>;
}
