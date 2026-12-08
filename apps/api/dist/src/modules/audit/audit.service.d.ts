import { PrismaService } from '../../prisma/prisma.service';
export declare class AuditService {
    private readonly prisma;
    private readonly logger;
    constructor(prisma: PrismaService);
    log(params: {
        actorId?: string;
        action: string;
        entity: string;
        entityId: string;
        metadata?: any;
    }): Promise<void>;
}
