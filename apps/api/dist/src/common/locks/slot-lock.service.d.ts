import { OnModuleInit, OnModuleDestroy } from '@nestjs/common';
export declare class SlotLockService implements OnModuleInit, OnModuleDestroy {
    private readonly logger;
    private redis;
    private readonly memoryLocks;
    onModuleInit(): Promise<void>;
    onModuleDestroy(): Promise<void>;
    acquireLock(doctorId: string, startAtIso: string, ttlMs?: number): Promise<string | null>;
    releaseLock(doctorId: string, startAtIso: string, token: string): Promise<boolean>;
}
