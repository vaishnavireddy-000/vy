import { PrismaService } from '../../prisma/prisma.service';
import { CreateMedicalRecordDto } from './dto/create-medical-record.dto';
import { AuditService } from '../audit/audit.service';
export declare class MedicalRecordsService {
    private readonly prisma;
    private readonly auditService;
    constructor(prisma: PrismaService, auditService: AuditService);
    createRecord(userId: string, appointmentId: string, dto: CreateMedicalRecordDto): Promise<{
        attachments: any;
        id: string;
        patientId: string;
        doctorId: string;
        createdAt: Date;
        diagnosis: string;
        notes: string;
        appointmentId: string;
    }>;
    getRecordByAppointment(user: any, appointmentId: string): Promise<{
        attachments: any;
        doctor: {
            name: string;
            specialization: string;
        };
        patient: {
            name: string;
        };
        id: string;
        patientId: string;
        doctorId: string;
        createdAt: Date;
        diagnosis: string;
        notes: string;
        appointmentId: string;
    }>;
}
