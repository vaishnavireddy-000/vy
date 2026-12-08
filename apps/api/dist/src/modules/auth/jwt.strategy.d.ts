import { Strategy } from 'passport-jwt';
import { PrismaService } from '../../prisma/prisma.service';
export interface JwtPayload {
    sub: string;
    email: string;
    role: string;
}
declare const JwtStrategy_base: new (...args: any[]) => Strategy;
export declare class JwtStrategy extends JwtStrategy_base {
    private readonly prisma;
    constructor(prisma: PrismaService);
    validate(payload: JwtPayload): Promise<{
        id: string;
        email: string;
        role: string;
        status: string;
        patientId: string;
        doctorId: string;
        patient: {
            id: string;
            createdAt: Date;
            name: string;
            userId: string;
            dob: Date | null;
            gender: string | null;
            address: string | null;
            bloodGroup: string | null;
            emergencyContact: string | null;
        };
        doctor: {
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
        };
    }>;
}
export {};
