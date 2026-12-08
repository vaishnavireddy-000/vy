export declare class CreateRuleDto {
    weekday: number;
    startTime: string;
    endTime: string;
    slotMinutes?: number;
}
export declare class CreateExceptionDto {
    date: string;
    isBlocked: boolean;
    startTime?: string;
    endTime?: string;
}
