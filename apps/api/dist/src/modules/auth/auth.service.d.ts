import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../../prisma/prisma.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { AuditService } from '../audit/audit.service';
export declare class AuthService {
    private readonly prisma;
    private readonly jwtService;
    private readonly auditService;
    constructor(prisma: PrismaService, jwtService: JwtService, auditService: AuditService);
    register(dto: RegisterDto): Promise<{
        accessToken: string;
        refreshToken: string;
        user: {
            id: any;
            email: any;
            role: any;
            patientId: any;
            doctorId: any;
            name: any;
            verified: any;
        };
    }>;
    login(dto: LoginDto): Promise<{
        accessToken: string;
        refreshToken: string;
        user: {
            id: any;
            email: any;
            role: any;
            patientId: any;
            doctorId: any;
            name: any;
            verified: any;
        };
    }>;
    refreshToken(token: string): Promise<{
        accessToken: string;
        refreshToken: string;
        user: {
            id: any;
            email: any;
            role: any;
            patientId: any;
            doctorId: any;
            name: any;
            verified: any;
        };
    }>;
    private generateTokens;
}
