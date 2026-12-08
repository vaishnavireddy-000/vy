import { AvailabilityService } from './availability.service';
import { CreateRuleDto, CreateExceptionDto } from './dto/create-rule.dto';
export declare class AvailabilityController {
    private readonly availabilityService;
    constructor(availabilityService: AvailabilityService);
    getAvailability(userId: string): Promise<{
        rules: {
            id: string;
            doctorId: string;
            weekday: number;
            startTime: string;
            endTime: string;
            slotMinutes: number;
        }[];
        exceptions: {
            id: string;
            doctorId: string;
            startTime: string | null;
            endTime: string | null;
            date: Date;
            isBlocked: boolean;
        }[];
    }>;
    createRule(userId: string, dto: CreateRuleDto): Promise<{
        id: string;
        doctorId: string;
        weekday: number;
        startTime: string;
        endTime: string;
        slotMinutes: number;
    }>;
    deleteRule(userId: string, ruleId: string): Promise<{
        success: boolean;
    }>;
    createException(userId: string, dto: CreateExceptionDto): Promise<{
        id: string;
        doctorId: string;
        startTime: string | null;
        endTime: string | null;
        date: Date;
        isBlocked: boolean;
    }>;
    deleteException(userId: string, exceptionId: string): Promise<{
        success: boolean;
    }>;
}
