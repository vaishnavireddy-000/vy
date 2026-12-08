import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { PrismaService } from '../../prisma/prisma.service';

export interface JwtPayload {
  sub: string;
  email: string;
  role: string;
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(private readonly prisma: PrismaService) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: process.env.JWT_SECRET || 'super-secret-medicare-jwt-key-2026-production-ready',
    });
  }

  async validate(payload: JwtPayload) {
    const user = await this.prisma.user.findUnique({
      where: { id: payload.sub },
      include: {
        patient: true,
        doctor: true,
      },
    });

    if (!user || user.status === 'SUSPENDED') {
      throw new UnauthorizedException({
        code: 'UNAUTHORIZED',
        message: 'Account is inactive or suspended',
      });
    }

    return {
      id: user.id,
      email: user.email,
      role: user.role,
      status: user.status,
      patientId: user.patient?.id || null,
      doctorId: user.doctor?.id || null,
      patient: user.patient,
      doctor: user.doctor,
    };
  }
}
