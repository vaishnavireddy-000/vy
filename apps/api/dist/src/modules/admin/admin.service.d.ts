import { PrismaService } from '../../prisma/prisma.service';
import { VerifyDoctorDto, UpdateUserStatusDto, QueryUsersDto, QueryAuditLogsDto } from './dto/admin.dto';
import { AuditService } from '../audit/audit.service';
export declare class AdminService {
    private readonly prisma;
    private readonly auditService;
    constructor(prisma: PrismaService, auditService: AuditService);
    verifyDoctor(adminId: string, doctorId: string, dto: VerifyDoctorDto): Promise<{
        user: {
            email: string;
        };
    } & {
        id: string;
        createdAt: Date;
        name: string;
        specialization: string;
        qualifications: string;
        experienceYears: number;
        licenseNo: string;
        fee: number;
        clinicAddress: string;
        verified: boolean;
        userId: string;
    }>;
    listUsers(query: QueryUsersDto): Promise<{
        users: {
            email: string;
            id: string;
            status: string;
            createdAt: Date;
            patient: {
                id: string;
                name: string;
            };
            doctor: {
                id: string;
                name: string;
                specialization: string;
                licenseNo: string;
                verified: boolean;
            };
            phone: string;
            role: string;
        }[];
        total: number;
        page: number;
        limit: number;
        totalPages: number;
    }>;
    updateUserStatus(adminId: string, userId: string, dto: UpdateUserStatusDto): Promise<{
        email: string;
        id: string;
        status: string;
        createdAt: Date;
        updatedAt: Date;
        phone: string | null;
        passwordHash: string;
        role: string;
    }>;
    getAuditLogs(query: QueryAuditLogsDto): Promise<{
        logs: {
            metadata: any;
            actor: {
                email: string;
                id: string;
                role: string;
            };
            id: string;
            createdAt: Date;
            action: string;
            entity: string;
            entityId: string;
            actorId: string | null;
        }[];
        total: number;
        page: number;
        limit: number;
        totalPages: number;
    }>;
}
