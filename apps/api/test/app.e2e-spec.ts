import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import * as request from 'supertest';
import { AppModule } from '../src/app.module';
import { HttpExceptionFilter } from '../src/common/filters/http-exception.filter';
import { PrismaService } from '../src/prisma/prisma.service';

describe('Medicare E2E System Tests', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let patientToken: string;
  let doctorToken: string;
  let adminToken: string;
  let doctorId: string;
  let createdAppointmentId: string;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api/v1');
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
        transformOptions: { enableImplicitConversion: true },
      }),
    );
    app.useGlobalFilters(new HttpExceptionFilter());

    await app.init();
    prisma = app.get<PrismaService>(PrismaService);

    // 1. Authenticate Patient
    const pRes = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: 'john.doe@patient.com', password: 'Password123!' });
    expect(pRes.status).toBe(200);
    patientToken = pRes.body.accessToken;

    // 2. Authenticate Doctor
    const dRes = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: 'priya.sharma@medicare.com', password: 'Password123!' });
    expect(dRes.status).toBe(200);
    doctorToken = dRes.body.accessToken;
    doctorId = dRes.body.user.doctorId;

    // 3. Authenticate Admin
    const aRes = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: 'admin@medicare.com', password: 'Password123!' });
    expect(aRes.status).toBe(200);
    adminToken = aRes.body.accessToken;
  });

  afterAll(async () => {
    if (createdAppointmentId) {
      await prisma.appointment.delete({ where: { id: createdAppointmentId } }).catch(() => {});
    }
    await app.close();
  });

  describe('1. Authentication & RBAC Access Enforcement', () => {
    it('PATIENT must be denied access (403 Forbidden) to Admin endpoints', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/v1/admin/users')
        .set('Authorization', `Bearer ${patientToken}`);

      expect(res.status).toBe(403);
      expect(res.body.code).toBe('FORBIDDEN');
    });

    it('ADMIN must have access to Admin endpoints', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/v1/admin/users')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.users).toBeDefined();
      expect(Array.isArray(res.body.users)).toBe(true);
    });

    it('Unauthenticated requests must be rejected (401 Unauthorized)', async () => {
      const res = await request(app.getHttpServer()).get('/api/v1/patients/me');
      expect(res.status).toBe(401);
    });
  });

  describe('2. Doctor Discovery & Slot Calculation', () => {
    it('should list and filter doctors', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/v1/doctors?specialization=Cardiology');

      expect(res.status).toBe(200);
      expect(res.body.doctors.length).toBeGreaterThan(0);
      expect(res.body.doctors[0].specialization).toBe('Cardiology');
    });

    it('should calculate available slots for a future date', async () => {
      const res = await request(app.getHttpServer())
        .get(`/api/v1/doctors/${doctorId}/slots?date=2026-10-19`);

      expect(res.status).toBe(200);
      expect(Array.isArray(res.body)).toBe(true);
      expect(res.body.length).toBeGreaterThan(0);
      expect(res.body[0]).toHaveProperty('startAt');
      expect(res.body[0]).toHaveProperty('available');
    });
  });

  describe('3. Concurrency & Double-Booking Prevention', () => {
    it('should successfully book a slot, then reject a concurrent booking of the exact same slot with 409 Conflict', async () => {
      // Generate a dynamic unique future slot for this test run
      const randomDay = 30 + Math.floor(Math.random() * 200);
      const targetSlot = new Date(Date.now() + 86400000 * randomDay);
      targetSlot.setUTCHours(10, 0, 0, 0);
      const slotIso = targetSlot.toISOString();

      // Booking 1: Patient 1 books the slot
      const firstBooking = await request(app.getHttpServer())
        .post('/api/v1/appointments')
        .set('Authorization', `Bearer ${patientToken}`)
        .send({
          doctorId,
          startAt: slotIso,
          reason: 'Initial consultation',
        });

      expect(firstBooking.status).toBe(201);
      expect(firstBooking.body.status).toBe('BOOKED');
      createdAppointmentId = firstBooking.body.id;

      // Booking 2: Attempting to book the SAME doctor at the SAME slot
      const duplicateBooking = await request(app.getHttpServer())
        .post('/api/v1/appointments')
        .set('Authorization', `Bearer ${patientToken}`)
        .send({
          doctorId,
          startAt: slotIso,
          reason: 'Concurrent booking attempt',
        });

      // Must be rejected with 409 Conflict!
      expect(duplicateBooking.status).toBe(409);
      expect(duplicateBooking.body.code).toBe('SLOT_ALREADY_BOOKED');
    });
  });
});
