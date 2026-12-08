import { MedicalRecordsService } from './medical-records.service';
import { CreateMedicalRecordDto } from './dto/create-medical-record.dto';
export declare class MedicalRecordsController {
    private readonly recordsService;
    constructor(recordsService: MedicalRecordsService);
    create(userId: string, appointmentId: string, dto: CreateMedicalRecordDto): Promise<{
        attachments: any;
        id: string;
        patientId: string;
        doctorId: string;
        createdAt: Date;
        diagnosis: string;
        notes: string;
        appointmentId: string;
    }>;
    findOne(user: any, appointmentId: string): Promise<{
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
