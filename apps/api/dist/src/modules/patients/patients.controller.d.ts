import { PatientsService } from './patients.service';
import { UpdatePatientDto } from './dto/update-patient.dto';
export declare class PatientsController {
    private readonly patientsService;
    constructor(patientsService: PatientsService);
    getProfile(userId: string): Promise<{
        user: {
            email: string;
            createdAt: Date;
            phone: string;
            role: string;
        };
    } & {
        id: string;
        createdAt: Date;
        name: string;
        userId: string;
        dob: Date | null;
        gender: string | null;
        address: string | null;
        bloodGroup: string | null;
        emergencyContact: string | null;
    }>;
    updateProfile(userId: string, dto: UpdatePatientDto): Promise<{
        user: {
            email: string;
            phone: string;
        };
    } & {
        id: string;
        createdAt: Date;
        name: string;
        userId: string;
        dob: Date | null;
        gender: string | null;
        address: string | null;
        bloodGroup: string | null;
        emergencyContact: string | null;
    }>;
    getMyRecords(userId: string): Promise<{
        medicalRecords: {
            attachments: any;
            doctor: {
                name: string;
                specialization: string;
            };
            appointment: {
                startAt: Date;
                endAt: Date;
                reason: string;
            };
            id: string;
            patientId: string;
            doctorId: string;
            createdAt: Date;
            diagnosis: string;
            notes: string;
            appointmentId: string;
        }[];
        prescriptions: {
            medicines: any;
            doctor: {
                name: string;
                specialization: string;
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
        }[];
    }>;
}
