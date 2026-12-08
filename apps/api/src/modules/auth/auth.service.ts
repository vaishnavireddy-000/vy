import {
  Injectable,
  ConflictException,
  UnauthorizedException,
  BadRequestException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { PrismaService } from '../../prisma/prisma.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { AuditService } from '../audit/audit.service';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly auditService: AuditService,
  ) {}

  async register(dto: RegisterDto) {
    const existing = await this.prisma.user.findUnique({
      where: { email: dto.email.toLowerCase().trim() },
    });

    if (existing) {
      throw new ConflictException({
        code: 'EMAIL_ALREADY_EXISTS',
        message: 'A user with this email address already exists',
      });
    }

    if (dto.role === 'DOCTOR' && !dto.licenseNo) {
      throw new BadRequestException({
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
      } else if (dto.role === 'DOCTOR') {
        const doctor = await tx.doctor.create({
          data: {
            userId: user.id,
            name: dto.name,
            specialization: dto.specialization || 'General Physician',
            qualifications: dto.qualifications || 'MBBS',
            experienceYears: dto.experienceYears || 1,
            licenseNo: dto.licenseNo!,
            fee: dto.fee || 50,
            clinicAddress: dto.clinicAddress || 'Main Clinic',
            verified: false, // Must be verified by admin
          },
        });

        // Create default weekday availability rules (Mon-Fri 09:00 - 17:00, 30 min)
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

  async login(dto: LoginDto) {
    const email = dto.email.toLowerCase().trim();
    const user = await this.prisma.user.findUnique({
      where: { email },
      include: {
        patient: true,
        doctor: true,
      },
    });

    if (!user) {
      throw new UnauthorizedException({
        code: 'INVALID_CREDENTIALS',
        message: 'Invalid email or password',
      });
    }

    if (user.status === 'SUSPENDED') {
      throw new UnauthorizedException({
        code: 'ACCOUNT_SUSPENDED',
        message: 'Your account has been suspended. Please contact support.',
      });
    }

    const isMatch = await bcrypt.compare(dto.password, user.passwordHash);
    if (!isMatch) {
      throw new UnauthorizedException({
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

  async refreshToken(token: string) {
    try {
      const refreshSecret =
        process.env.JWT_REFRESH_SECRET || 'super-secret-medicare-refresh-jwt-key-2026';
      const payload = this.jwtService.verify(token, { secret: refreshSecret });

      const user = await this.prisma.user.findUnique({
        where: { id: payload.sub },
        include: { patient: true, doctor: true },
      });

      if (!user || user.status === 'SUSPENDED') {
        throw new UnauthorizedException({
          code: 'UNAUTHORIZED',
          message: 'User no longer active',
        });
      }

      return this.generateTokens(user);
    } catch (err) {
      throw new UnauthorizedException({
        code: 'INVALID_REFRESH_TOKEN',
        message: 'Invalid or expired refresh token',
      });
    }
  }

  private async generateTokens(user: any) {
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
}
