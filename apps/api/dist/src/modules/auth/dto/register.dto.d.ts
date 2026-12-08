export declare class RegisterDto {
    email: string;
    password: string;
    role: 'PATIENT' | 'DOCTOR';
    name: string;
    phone?: string;
    dob?: string;
    gender?: string;
    bloodGroup?: string;
    emergencyContact?: string;
    specialization?: string;
    qualifications?: string;
    experienceYears?: number;
    licenseNo?: string;
    fee?: number;
    clinicAddress?: string;
}
