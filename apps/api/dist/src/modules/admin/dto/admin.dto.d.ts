export declare class VerifyDoctorDto {
    verified: boolean;
}
export declare class UpdateUserStatusDto {
    status: 'ACTIVE' | 'SUSPENDED';
}
export declare class QueryUsersDto {
    role?: string;
    status?: string;
    page?: number;
    limit?: number;
}
export declare class QueryAuditLogsDto {
    entity?: string;
    action?: string;
    page?: number;
    limit?: number;
}
