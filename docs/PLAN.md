# Implementation Plan: Doctor Appointment Management System

## System Overview
A full-stack, enterprise-grade **Doctor Appointment Management System** designed as a modular monolith in NestJS and React with TypeScript, PostgreSQL (Prisma ORM), Redis (BullMQ queues and distributed slot locking), and role-based access control (PATIENT, DOCTOR, ADMIN).

---

## Execution Roadmap

### Phase 1: Architecture & Design Documentation (`/docs`)
1. **`/docs/HLD.md` (High-Level Design)**
   - **System Context & Component Diagram (Mermaid)**: Web Client → API Gateway/NestJS Monolith → Domain Modules (Auth, Patient, Doctor, Availability, Appointment, MedicalRecord, Prescription, Notification, Admin, Audit) → PostgreSQL, Redis, Mail/SMS provider, Object Storage.
   - **Architecture Style & Evolution**: Modular monolith benefits (shared transaction boundaries, zero network latency between domains, unified deployment) and clear bounded contexts for splitting into microservices.
   - **Deployment Diagram (Mermaid)**: Multi-container setup (Nginx Reverse Proxy, NestJS API, React Web, PostgreSQL 16, Redis 7).
   - **Cross-Cutting Concerns**: JWT auth + refresh tokens, RBAC guards, global validation pipes, structured logging, centralized RFC 7807-style error responses (`{ code, message, details, timestamp }`), rate limiting (throttler), audit trail, Redis caching, OpenTelemetry/Prometheus observability.
   - **Non-Functional Requirements (NFRs)**: Data encryption at rest/in transit, DPDP Act 2023 (Digital Personal Data Protection Act of India) compliance (consent logging, patient data minimization, right to erasure), high availability, UTC storage with localized timezone projection.
   - **Design Trade-offs & Rationale**: Concurrency controls, distributed locks vs DB isolation levels, modular monolith vs microservices.

2. **`/docs/LLD.md` (Low-Level Design)**
   - **Database Schema & ER Diagram (Mermaid)**: Full entity relationships for `User`, `Patient`, `Doctor`, `AvailabilityRule`, `AvailabilityException`, `Appointment`, `MedicalRecord`, `Prescription`, `Notification`, and `AuditLog`. Includes compound indexes, foreign keys, and active appointment uniqueness constraints.
   - **Complete API Catalog & DTOs**: REST/OpenAPI endpoint catalog covering paths, HTTP methods, RBAC permissions, request body DTOs, response schemas, and error codes (400, 401, 403, 404, 409, 422).
   - **Backend Class Design & Mermaid Class Diagrams**: Controllers, Services, Repositories, DTOs, Guards, and Mappers. Full specification of `SlotGeneratorService` algorithm (`Weekly Rules + Overrides/Exceptions - Booked/Locked Slots = Available Slots`).
   - **Sequence Diagrams (Mermaid)**:
     - Slot Booking with Redis Lock + DB Transaction
     - Rescheduling Flow with Atomic Slot Swapping
     - Cancellation Flow with Cutoff Window Validation
     - BullMQ Reminder Scheduling (24h & 1h) & Dispatch
     - Medical Record & Prescription Creation with Doctor Assignment Verification
   - **Concurrency & State Machine Specifications**: State transitions (`BOOKED -> CONFIRMED -> COMPLETED`, `CANCELLED`, `NO_SHOW`), Redis `SET NX PX` mutex locks, and N-hour cancellation cutoff.
   - **Frontend Architecture**: Folder structure, route map, page catalog, React Query cache invalidation strategy, and authentication state flow.

---

### Phase 2: Database Layer & Data Seeding
1. **Prisma Configuration & Schema (`/apps/api/prisma`)**
   - Full Prisma schema modeling all 10 domain entities.
   - Partial unique index on `[doctorId, startAt]` where `status NOT IN ['CANCELLED']` (or composite model constraint with transactional conflict check).
   - Relations, cascade rules, and field validations.
2. **Database Seeding (`seed.ts`)**
   - 1 Admin (`admin@medicare.com`)
   - 3 Doctors across distinct specializations (Cardiology, Dermatology, Pediatrics) with complete weekly availability rules and exception dates.
   - 3 Patients with health profiles, emergency contacts, and past records.
   - Sample appointments across various states (`BOOKED`, `CONFIRMED`, `COMPLETED`, `CANCELLED`).
   - Sample prescriptions and medical records.

---

### Phase 3: Modular NestJS Backend (`/apps/api`)
1. **Core Infrastructure & Middlewares**
   - Global Validation Pipe with `class-validator` and `class-transformer`.
   - Global HTTP Exception Filter with unified `{ code, message, details, timestamp }`.
   - OpenAPI/Swagger module configured with Bearer Auth and interactive UI at `/api/docs`.
   - Redis Service & Distributed Lock helper (`SlotLockService`).
   - BullMQ Queue & Worker module for reminder jobs and notification events (with resilient in-memory fallback for local environments without standalone Redis).
2. **Domain Modules**
   - **AuthModule**: Register, Login, Refresh Token, Logout, JWT strategy, `RolesGuard`, `@Roles(...)` decorator.
   - **PatientsModule**: `GET/PUT /patients/me`, `GET /patients/me/records`.
   - **DoctorsModule**: `GET /doctors` (multi-field search, filters, pagination), `GET /doctors/:id`, `GET /doctors/:id/slots?date=`, `PUT /doctors/me`.
   - **AvailabilityModule**: Weekly recurring schedules (`AvailabilityRule`), one-off overrides/blocks (`AvailabilityException`), and `SlotGeneratorService`.
   - **AppointmentsModule**:
     - Concurrency-safe booking with Redis lock + DB transaction (`POST /appointments`).
     - Atomic reschedule (`PATCH /appointments/:id/reschedule`).
     - Cutoff-aware cancellation (`PATCH /appointments/:id/cancel`).
     - Status updates (`PATCH /appointments/:id/status`).
     - BullMQ job enqueueing for 24h and 1h reminders.
   - **MedicalRecordsModule & PrescriptionsModule**: Creation restricted to the treating doctor, retrieval scoped to authorized patient and doctor.
   - **AdminModule**: Verify/unverify doctors, user list & management, audit log inspection.
   - **AuditModule**: Interceptor logging all mutations to `AuditLog`.

---

### Phase 4: Modern React + Vite Frontend (`/apps/web`)
1. **Design System & Shell**
   - Tailwind CSS with a clean medical/clinical theme (slate/emerald/cyan palette, soft borders, glassmorphic cards, responsive typography).
   - Navigation header, role-based sidebar, responsive drawer, notifications toast system.
2. **Page Catalog**
   - **Auth Pages**: Login, Registration (Patient vs Doctor tabs), Protected Route wrappers.
   - **Patient Portal**:
     - Patient Dashboard (upcoming appointments, past visits, quick metrics).
     - Doctor Search & Directory (filtering by specialization, availability, name, fee, rating).
     - Doctor Profile & Interactive Slot Picker (calendar picker, dynamic time slots).
     - Appointment Booking & Confirmation modal.
     - My Appointments (status badges, reschedule & cancel modals with cutoff countdown).
     - My Medical Records & Prescriptions view (downloadable/printable prescriptions).
   - **Doctor Portal**:
     - Doctor Dashboard (today's schedule, patient queue, quick actions).
     - Doctor Calendar (Day and Week views with slot status indicators).
     - Availability Manager (weekly working hours grid, slot duration, blocked date picker).
     - Appointment Manager (confirm, complete, mark no-show).
     - Prescription & Medical Record Form (multi-medicine builder: name, dosage, frequency, duration, instructions).
   - **Admin Portal**:
     - Doctor Verification Queue (license review, approve/reject).
     - User Management (status active/suspended, role filtering).
     - System Audit Logs (actor, entity, action, timestamp, metadata viewer).

---

### Phase 5: Automated Testing
1. **Unit Tests (Jest)**
   - `SlotGeneratorService.spec.ts`: Slot intervals, buffer times, blocked exception dates, rule overlaps.
   - `AppointmentService.spec.ts`: Double-booking detection, N-hour cancellation cutoff enforcement, invalid state machine transitions.
2. **E2E Integration Tests (Supertest)**
   - Full booking workflow (`POST /appointments`) & slot lock conflict simulation (`409 Conflict`).
   - Role-Based Access Control (RBAC) tests: Patients blocked from doctor/admin routes; doctors prevented from modifying records of patients they do not treat.
3. **Playwright / End-to-End UI Flow Tests**
   - User login flow, doctor search, appointment booking test, and dashboard render verification.

---

### Phase 6: Docker Infrastructure & Documentation
1. **Containerization**
   - `docker-compose.yml`: Services for `api`, `web`, `postgres`, `redis`.
   - `Dockerfile.api` & `Dockerfile.web`.
   - Multi-stage Docker builds for optimal production image size.
   - Complete `.env.example` with well-documented configuration defaults.
2. **Root `README.md`**
   - Architecture summary, quickstart guide (local and Docker), environment variables, test execution instructions, and API docs URL.

---

## Verification & Quality Gates
- **Type Safety**: Zero `any` where strict types apply; shared TypeScript types/DTOs.
- **Linters & Build**: Clean build of `@apps/api` and `@apps/web` with no broken references.
- **Test Coverage**: All unit and e2e test suites passing cleanly.
- **Aesthetics & UX**: Polished UI with responsive layout, empty states, loading skeletons, and accessible form validations.
