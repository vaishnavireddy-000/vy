import { PrescriptionsService } from './prescriptions.service';
import { CreatePrescriptionDto } from './dto/create-prescription.dto';
export declare class PrescriptionsController {
    private readonly prescriptionsService;
    constructor(prescriptionsService: PrescriptionsService);
    create(userId: string, appointmentId: string, dto: CreatePrescriptionDto): Promise<{
        medicines: any;
        id: string;
        patientId: string;
        doctorId: string;
        createdAt: Date;
        appointmentId: string;
        instructions: string | null;
    }>;
    findOne(user: any, appointmentId: string): Promise<{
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
