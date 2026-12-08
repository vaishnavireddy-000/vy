"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const testing_1 = require("@nestjs/testing");
const common_1 = require("@nestjs/common");
const request = require("supertest");
const app_module_1 = require("../src/app.module");
const http_exception_filter_1 = require("../src/common/filters/http-exception.filter");
const prisma_service_1 = require("../src/prisma/prisma.service");
describe('Medicare E2E System Tests', () => {
    let app;
    let prisma;
    let patientToken;
    let doctorToken;
    let adminToken;
    let doctorId;
    let createdAppointmentId;
    beforeAll(async () => {
        const moduleFixture = await testing_1.Test.createTestingModule({
            imports: [app_module_1.AppModule],
        }).compile();
        app = moduleFixture.createNestApplication();
        app.setGlobalPrefix('api/v1');
        app.useGlobalPipes(new common_1.ValidationPipe({
            whitelist: true,
            forbidNonWhitelisted: true,
            transform: true,
            transformOptions: { enableImplicitConversion: true },
        }));
        app.useGlobalFilters(new http_exception_filter_1.HttpExceptionFilter());
        await app.init();
        prisma = app.get(prisma_service_1.PrismaService);
        const pRes = await request(app.getHttpServer())
            .post('/api/v1/auth/login')
            .send({ email: 'john.doe@patient.com', password: 'Password123!' });
        expect(pRes.status).toBe(200);
        patientToken = pRes.body.accessToken;
        const dRes = await request(app.getHttpServer())
            .post('/api/v1/auth/login')
            .send({ email: 'priya.sharma@medicare.com', password: 'Password123!' });
        expect(dRes.status).toBe(200);
        doctorToken = dRes.body.accessToken;
        doctorId = dRes.body.user.doctorId;
        const aRes = await request(app.getHttpServer())
            .post('/api/v1/auth/login')
            .send({ email: 'admin@medicare.com', password: 'Password123!' });
        expect(aRes.status).toBe(200);
        adminToken = aRes.body.accessToken;
    });
    afterAll(async () => {
        if (createdAppointmentId) {
            await prisma.appointment.delete({ where: { id: createdAppointmentId } }).catch(() => { });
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
            const randomDay = 30 + Math.floor(Math.random() * 200);
            const targetSlot = new Date(Date.now() + 86400000 * randomDay);
            targetSlot.setUTCHours(10, 0, 0, 0);
            const slotIso = targetSlot.toISOString();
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
            const duplicateBooking = await request(app.getHttpServer())
                .post('/api/v1/appointments')
                .set('Authorization', `Bearer ${patientToken}`)
                .send({
                doctorId,
                startAt: slotIso,
                reason: 'Concurrent booking attempt',
            });
            expect(duplicateBooking.status).toBe(409);
            expect(duplicateBooking.body.code).toBe('SLOT_ALREADY_BOOKED');
        });
    });
});
//# sourceMappingURL=app.e2e-spec.js.map