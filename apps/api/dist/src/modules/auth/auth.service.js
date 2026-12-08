"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AuthService = void 0;
const common_1 = require("@nestjs/common");
const jwt_1 = require("@nestjs/jwt");
const bcrypt = require("bcryptjs");
const prisma_service_1 = require("../../prisma/prisma.service");
const audit_service_1 = require("../audit/audit.service");
let AuthService = class AuthService {
    constructor(prisma, jwtService, auditService) {
        this.prisma = prisma;
        this.jwtService = jwtService;
        this.auditService = auditService;
    }
    async register(dto) {
        const existing = await this.prisma.user.findUnique({
            where: { email: dto.email.toLowerCase().trim() },
        });
        if (existing) {
            throw new common_1.ConflictException({
                code: 'EMAIL_ALREADY_EXISTS',
                message: 'A user with this email address already exists',
            });
        }
        if (dto.role === 'DOCTOR' && !dto.licenseNo) {
            throw new common_1.BadRequestException({
                code: 'LICENSE_REQUIRED',
                message: 'Medical license number is mandatory for doctor registration',
            });
        }
        const passwordHash = await bcrypt.hash(dto.password, 10);
        const email = dto.email.toLowerCase().trim();
        const createdUser = await this.prisma.$transaction(async (tx) => {
            const user = await tx.user.create({
                data: {
                    email,
                    phone: dto.phone || null,
                    passwordHash,
                    role: dto.role,
                    status: 'ACTIVE',
                },
            });
            if (dto.role === 'PATIENT') {
                await tx.patient.create({
                    data: {
                        userId: user.id,
                        name: dto.name,
                        dob: dto.dob ? new Date(dto.dob) : null,
                        gender: dto.gender || null,
                        bloodGroup: dto.bloodGroup || null,
                        emergencyContact: dto.emergencyContact || null,
                    },
                });
            }
            else if (dto.role === 'DOCTOR') {
                const doctor = await tx.doctor.create({
                    data: {
                        userId: user.id,
                        name: dto.name,
                        specialization: dto.specialization || 'General Physician',
                        qualifications: dto.qualifications || 'MBBS',
                        experienceYears: dto.experienceYears || 1,
                        licenseNo: dto.licenseNo,
                        fee: dto.fee || 50,
                        clinicAddress: dto.clinicAddress || 'Main Clinic',
                        verified: false,
                    },
                });
                for (let weekday = 1; weekday <= 5; weekday++) {
                    await tx.availabilityRule.create({
                        data: {
                            doctorId: doctor.id,
                            weekday,
                            startTime: '09:00',
                            endTime: '17:00',
                            slotMinutes: 30,
                        },
                    });
                }
            }
            return user;
        });
        await this.auditService.log({
            actorId: createdUser.id,
            action: 'USER_REGISTER',
            entity: 'User',
            entityId: createdUser.id,
            metadata: { role: dto.role, email },
        });
        return this.generateTokens(createdUser);
    }
    async login(dto) {
        const email = dto.email.toLowerCase().trim();
        const user = await this.prisma.user.findUnique({
            where: { email },
            include: {
                patient: true,
                doctor: true,
            },
        });
        if (!user) {
            throw new common_1.UnauthorizedException({
                code: 'INVALID_CREDENTIALS',
                message: 'Invalid email or password',
            });
        }
        if (user.status === 'SUSPENDED') {
            throw new common_1.UnauthorizedException({
                code: 'ACCOUNT_SUSPENDED',
                message: 'Your account has been suspended. Please contact support.',
            });
        }
        const isMatch = await bcrypt.compare(dto.password, user.passwordHash);
        if (!isMatch) {
            throw new common_1.UnauthorizedException({
                code: 'INVALID_CREDENTIALS',
                message: 'Invalid email or password',
            });
        }
        await this.auditService.log({
            actorId: user.id,
            action: 'USER_LOGIN',
            entity: 'User',
            entityId: user.id,
        });
        return this.generateTokens(user);
    }
    async refreshToken(token) {
        try {
            const refreshSecret = process.env.JWT_REFRESH_SECRET || 'super-secret-medicare-refresh-jwt-key-2026';
            const payload = this.jwtService.verify(token, { secret: refreshSecret });
            const user = await this.prisma.user.findUnique({
                where: { id: payload.sub },
                include: { patient: true, doctor: true },
            });
            if (!user || user.status === 'SUSPENDED') {
                throw new common_1.UnauthorizedException({
                    code: 'UNAUTHORIZED',
                    message: 'User no longer active',
                });
            }
            return this.generateTokens(user);
        }
        catch (err) {
            throw new common_1.UnauthorizedException({
                code: 'INVALID_REFRESH_TOKEN',
                message: 'Invalid or expired refresh token',
            });
        }
    }
    async generateTokens(user) {
        const payload = {
            sub: user.id,
            email: user.email,
            role: user.role,
        };
        const accessToken = this.jwtService.sign(payload, {
            secret: process.env.JWT_SECRET || 'super-secret-medicare-jwt-key-2026-production-ready',
            expiresIn: '15m',
        });
        const refreshToken = this.jwtService.sign(payload, {
            secret: process.env.JWT_REFRESH_SECRET || 'super-secret-medicare-refresh-jwt-key-2026',
            expiresIn: '7d',
        });
        return {
            accessToken,
            refreshToken,
            user: {
                id: user.id,
                email: user.email,
                role: user.role,
                patientId: user.patient?.id || null,
                doctorId: user.doctor?.id || null,
                name: user.patient?.name || user.doctor?.name || 'Administrator',
                verified: user.doctor ? user.doctor.verified : true,
            },
        };
    }
};
exports.AuthService = AuthService;
exports.AuthService = AuthService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService,
        jwt_1.JwtService,
        audit_service_1.AuditService])
], AuthService);
//# sourceMappingURL=auth.service.js.map