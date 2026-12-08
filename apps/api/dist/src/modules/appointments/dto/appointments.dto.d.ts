export declare class BookAppointmentDto {
    doctorId: string;
    startAt: string;
    reason?: string;
}
export declare class RescheduleAppointmentDto {
    newStartAt: string;
    reason?: string;
}
export declare class CancelAppointmentDto {
    reason: string;
}
export declare class UpdateStatusDto {
    status: 'CONFIRMED' | 'COMPLETED' | 'NO_SHOW';
}
export declare class QueryAppointmentDto {
    status?: string;
    page?: number;
    limit?: number;
}
