export declare class DoctorQueryDto {
    search?: string;
    specialization?: string;
    minFee?: number;
    maxFee?: number;
    verified?: boolean;
    page?: number;
    limit?: number;
}
export declare class UpdateDoctorDto {
    name?: string;
    phone?: string;
    specialization?: string;
    qualifications?: string;
    experienceYears?: number;
    fee?: number;
    clinicAddress?: string;
}
