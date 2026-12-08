# High-Level Design (HLD): Doctor Appointment Management System

## 1. Executive Summary & System Overview
The **Doctor Appointment Management System** is an enterprise-grade digital healthcare platform engineered to streamline clinical scheduling, consultation management, and patient care workflows. The platform handles end-to-end interactions across four core personas: **Patients**, **Doctors**, **Staff/Admins**, and **External Notification Services (Email/SMS)**.

Key operational capabilities:
- **Patients**: Dynamic doctor discovery with real-time filters (specialization, consultation fee, geography, real-time availability slots), resilient appointment booking with double-booking prevention, self-service rescheduling and cancellation within SLA windows, and access to encrypted health records and digital prescriptions.
- **Doctors**: Configurable availability rules (weekly templates, consultation slot granularity, buffer durations, blocked leaves/exceptions), interactive calendar views (day/week), appointment lifecycle management (Confirm, Complete, No-Show), and clinical documentation (SOAP notes, ICD-coded diagnoses, structured prescriptions).
- **Appointment Lifecycle**: High-concurrency slot reservations utilizing distributed locking with transactional database guarantees, automated reminder queues (24h and 1h intervals), and auditing.
- **Admin & Compliance**: Doctor credential verification, user role lifecycle management, and immutable audit logs adhering to India's **Digital Personal Data Protection Act (DPDP Act 2023)**.

---

## 2. System Context & Component Architecture

### 2.1 System Context Diagram (C4 Level 1 / Level 2)

```mermaid
graph TB
    subgraph External_Users [Users & Clients]
        PatientUser["Patient (Browser / Mobile Web)"]
        DoctorUser["Doctor (Browser / Tablet)"]
        AdminUser["System Administrator"]
    end

    subgraph Edge_Layer [Edge & Security Layer]
        ReverseProxy["Reverse Proxy / Nginx & TLS Termination"]
        RateLimiter["Rate Limiter (Throttler / Token Bucket)"]
    end

    subgraph Application_Core [NestJS Modular Monolith API Gateway]
        AuthMod["Auth & RBAC Module"]
        PatientMod["Patient Domain Module"]
        DoctorMod["Doctor Domain Module"]
        AvailMod["Availability & Slot Engine"]
        ApptMod["Appointment Engine"]
        MedRecMod["Medical Records Module"]
        PrescMod["Prescription Module"]
        NotifMod["Notification & Reminder Engine"]
        AdminMod["Admin & Compliance Module"]
        AuditMod["Audit Trail Interceptor"]
    end

    subgraph Data_Storage [Persistence & Cache]
        PostgreSQL[("PostgreSQL 16 Primary DB\n(ACID, Prisma ORM, Unique Partial Indexes)")]
        RedisCache[("Redis 7\n(Distributed Mutex, BullMQ Queues, Cache)")]
        ObjectStore["Encrypted Object Storage / S3\n(Medical Attachments, Scans)"]
    end

    subgraph External_Services [Third-Party Integrations]
        EmailGateway["SMTP / SendGrid Gateway"]
        SMSGateway["SMS / WhatsApp Twilio Gateway"]
    end

    PatientUser -->|HTTPS / REST| ReverseProxy
    DoctorUser -->|HTTPS / REST| ReverseProxy
    AdminUser -->|HTTPS / REST| ReverseProxy

    ReverseProxy --> RateLimiter
    RateLimiter --> Application_Core

    AuthMod -.-> PatientMod & DoctorMod & AdminMod
    ApptMod --> AvailMod
    ApptMod --> NotifMod
    MedRecMod --> PrescMod
    AuditMod -.-> Application_Core

    Application_Core -->|Prisma Client| PostgreSQL
    Application_Core -->|ioredis / BullMQ| RedisCache
    MedRecMod -->|Signed URLs| ObjectStore

    NotifMod -->|Dispatch Async| EmailGateway
    NotifMod -->|Dispatch Async| SMSGateway
```

### 2.2 Component Responsibilities & Module Matrix

| Module | Core Responsibilities | Inbound Triggers | Outbound Dependencies |
| :--- | :--- | :--- | :--- |
| **AuthModule** | Registration, bcrypt password hashing, JWT issue/refresh, RBAC Guards (`PATIENT`, `DOCTOR`, `ADMIN`). | Client `/auth/*` HTTP requests | PostgreSQL (`User` model) |
| **PatientModule** | Patient health profiles, emergency contacts, medical history retrieval. | Patient HTTP requests | PostgreSQL (`Patient` model) |
| **DoctorModule** | Doctor catalog, search with multi-faceted filtering, bio, clinic address, licensing. | Public/Doctor HTTP requests | PostgreSQL (`Doctor` model) |
| **AvailabilityModule** | Weekly working schedule evaluation, blocked leaves, `SlotGeneratorService`. | Search & Doctor setup | DoctorModule, PostgreSQL (`AvailabilityRule`, `AvailabilityException`) |
| **AppointmentModule** | Concurrency-safe booking, rescheduling, cancellation cutoff enforcement, status transitions. | Patient/Doctor HTTP requests | Redis (slot locks), PostgreSQL (`Appointment`), NotifModule |
| **MedicalRecordModule**| Doctor SOAP clinical notes, attachments, diagnosis storage, access control checks. | Treating Doctor HTTP requests | PostgreSQL (`MedicalRecord`), S3/Storage |
| **PrescriptionModule** | Structured medication JSON formatting (drug name, dosage, frequency, duration, advice). | Treating Doctor HTTP requests | PostgreSQL (`Prescription`), AppointmentModule |
| **NotificationModule** | BullMQ delayed reminder scheduling (24-hour and 1-hour), email/SMS dispatch worker. | Appointment events, BullMQ cron | Redis, Email/SMS Gateways |
| **AdminModule** | Doctor medical board license verification, user suspensions, audit inquiry. | Admin HTTP requests | PostgreSQL (`User`, `Doctor`, `AuditLog`) |
| **AuditModule** | Centralized interceptor logging mutation actors, actions, entities, diffs, IP addresses. | Global Request Interceptor | PostgreSQL (`AuditLog`) |

---

## 3. Architecture Style: Modular Monolith & Evolution Path

### 3.1 Why Modular Monolith?
1. **Strong Domain Encapsulation with Zero Network Overhead**: Each domain (Appointments, Doctors, Availability) maintains strict boundaries with dedicated controllers, services, repositories, and DTOs. Cross-module calls occur via type-safe in-process interfaces rather than fragile internal HTTP or gRPC calls.
2. **ACID Transactional Guarantees**: Appointment booking and slot reservation require strict consistency across appointment creation, slot status, audit logging, and reminder queues. In a distributed microservices setup, this requires complex 2-phase commits or Sagas with compensating transactions. A modular monolith achieves atomic DB transactions (`prisma.$transaction`) with total reliability.
3. **Operational Simplicity & Cost Efficiency**: A single deployment unit simplifies CI/CD, telemetry, logging, and monitoring without requiring service mesh overhead (Istio/Linkerd) or distributed tracing sprawl.

### 3.2 Microservices Deconstruction Blueprint (Day 2 Evolution)
Should system traffic scale to millions of concurrent bookings, the modular monolith can cleanly decouple into microservices along established domain boundaries:

```mermaid
graph LR
    subgraph Deconstructed_Services [Future Microservices Target]
        S_Auth["Identity & Auth Service\n(OAuth2, JWT Issuer)"]
        S_Doctor["Doctor & Catalog Service\n(Elasticsearch / Read Replica)"]
        S_Booking["Booking Engine\n(Redis Locks, High TPS DB)"]
        S_EHR["Electronic Health Records (EHR)\n(HIPAA/DPDP Encrypted Vault)"]
        S_Notif["Notification Worker Service\n(Kafka / BullMQ Cluster)"]
    end

    EventBus(("Apache Kafka / Event Mesh"))

    S_Booking -->|AppointmentCreatedEvent| EventBus
    EventBus -->|Consume| S_Notif
    EventBus -->|Consume| S_EHR
    EventBus -->|Update Metrics| S_Doctor
```

- **Domain Events**: Internal event emitters (`EventEmitter2`) will be swapped for an event broker (Apache Kafka or AWS SQS/SNS).
- **Independent Databases**: `Appointments` and `MedicalRecords` can be moved to dedicated physical schemas with distinct encryption keys.

---

## 4. Deployment Architecture & Infrastructure

### 4.1 Containerized Deployment Topology

```mermaid
graph TB
    subgraph Public_Internet [Public Internet]
        ClientWeb["Web Browser (React SPA)"]
    end

    subgraph Docker_Network ["Docker Compose Bridge Network (app-network)"]
        Nginx["Nginx Reverse Proxy (Port 80 / 443)\n- SSL Termination\n- Static Assets (/)\n- API Proxy (/api -> nestjs:4000)"]
        
        subgraph Web_Container ["Container: web (Port 80)"]
            ReactApp["Vite Production Build (Nginx Static Serve)"]
        end

        subgraph API_Container ["Container: api (Port 4000)"]
            NestJSApp["Node.js / NestJS Monolith\n(Cluster Mode / Multi-worker)"]
        end

        subgraph DB_Container ["Container: postgres (Port 5432)"]
            PostgresDB[("PostgreSQL 16 Alpine\nPersistent Volume (pg_data)")]
        end

        subgraph Cache_Container ["Container: redis (Port 6379)"]
            RedisServer[("Redis 7 Alpine\nPersistent Volume (redis_data)")]
        end
    end

    ClientWeb -->|Port 80 / 443| Nginx
    Nginx -->|Proxy /| Web_Container
    Nginx -->|Proxy /api/| API_Container
    NestJSApp -->|TCP 5432| DB_Container
    NestJSApp -->|TCP 6379| Cache_Container
```

### 4.2 Multi-Stage Environment Profiles
- **Local Dev**: Node.js v20+, Vite HMR (port 5173), NestJS nodemon watch (port 4000), local/containerized database and Redis cache with in-memory fallback.
- **Docker Production**: Multi-stage lightweight Alpine images, compiled assets served via Nginx, secrets injected via environment variables (`.env`).

---

## 5. Cross-Cutting Concerns

### 5.1 Authentication, Authorization & RBAC
- **Token Strategy**:
  - **Access Token**: Short-lived (15 minutes), signed with `JWT_SECRET` (HMAC SHA-256), payload containing `{ sub, email, role, patientId?, doctorId? }`.
  - **Refresh Token**: Long-lived (7 days), stored hashed in DB, rotatable on use to prevent replay attacks.
- **Role-Based Access Control (RBAC)**:
  - Custom decorators `@Roles(Role.PATIENT, Role.DOCTOR, Role.ADMIN)`.
  - Global `JwtAuthGuard` + `RolesGuard`.
  - Object-level ownership validation (e.g. patients can only query their own appointments; doctors can only access records of patients with scheduled or completed consultations).

### 5.2 Validation & Serialization
- Centralized `ValidationPipe` with `{ whitelist: true, forbidNonWhitelisted: true, transform: true }`.
- Strongly typed Request DTOs using `class-validator` and `class-transformer`.
- Zod schemas on the React frontend ensuring dual-sided contract consistency.

### 5.3 Uniform Error Handling & RFC 7807 Compliance
All API exceptions pass through a global `HttpExceptionFilter` producing an unambiguous, deterministic envelope:
```json
{
  "code": "SLOT_ALREADY_BOOKED",
  "message": "The selected consultation slot is no longer available.",
  "details": {
    "doctorId": "doc-uuid-123",
    "requestedSlot": "2026-10-10T10:00:00.000Z"
  },
  "timestamp": "2026-10-06T21:45:00.000Z",
  "path": "/api/v1/appointments"
}
```

### 5.4 Concurrency Control: Distributed Lock + DB Constraint
To guarantee zero double-booking under high concurrent load:
1. **Tier 1 (Application Mutex)**: Redis distributed lock using `SET slot_lock:{doctorId}:{slotTimestamp} {requestId} NX PX 5000`. If key exists, reject immediately with `409 Conflict`.
2. **Tier 2 (Database Transaction)**: Within `prisma.$transaction`:
   - Query conflicting active appointments for `doctorId` between `[startAt, endAt)`.
   - Insert new appointment record.
3. **Tier 3 (Database Constraint)**: A partial unique index on `(doctor_id, start_at) WHERE status != 'CANCELLED'`. Any duplicate attempt raises a database unique violation (P2002 in Prisma), safely caught and converted to `409 Conflict`.
4. **Lock Release**: Redis lock released via Lua script verifying token ownership.

### 5.5 Observability, Logging & Audit Trails
- **Structured JSON Logging**: Request ID correlation (`x-correlation-id`) propagated through request lifecycles.
- **Audit Logging**: `AuditLog` entity captures `actorId`, `action` (e.g., `APPOINTMENT_BOOKED`, `PRESCRIPTION_WRITTEN`, `DOCTOR_VERIFIED`), `entity`, `entityId`, and JSON snapshot diffs.

---

## 6. Non-Functional Requirements (NFRs) & Compliance

### 6.1 India's Digital Personal Data Protection Act (DPDP Act 2023)
Healthcare records constitute sensitive personal data. The system embeds statutory compliance:
- **Data Minimization & Purpose Limitation**: Only data essential for clinical care (DOB, blood group, emergency contact) is collected.
- **Patient Consent Log**: Explicit consent timestamp stored on patient registration.
- **Right to Erasure & Anonymization**: Administrative workflows to anonymize patient identifiers upon verified data subject requests while retaining clinical prescription audit trails.
- **Encryption at Rest & In Transit**: AES-256 for database volumes and column-level encryption for sensitive diagnoses; TLS 1.3 for all in-flight traffic.

### 6.2 Timezone Architecture
- **Storage Standard**: All timestamps (`start_at`, `end_at`, `created_at`, `scheduled_for`) are strictly stored in **UTC (ISO-8601)** in PostgreSQL.
- **Doctor Working Rules**: Weekly schedules (`weekday` 0-6, `start_time` "09:00", `end_time` "17:00") evaluated in the doctor's designated timezone (defaulting to Indian Standard Time `Asia/Kolkata` `+05:30`), then normalized to UTC before slot projection.
- **Client Presentation**: Frontend parses UTC ISO strings into user browser locale using standard date utilities (`date-fns` / `Intl.DateTimeFormat`).

### 6.3 Scalability & Availability Targets
- **Throughput**: Target 500+ read RPS for doctor search and slot browsing; 100+ concurrent write RPS for peak morning booking windows.
- **Availability**: 99.9% uptime SLA with stateless API containers enabling horizontal pod scaling.

---

## 7. Key Design Decisions & Trade-Offs

| Decision | Chosen Approach | Alternative Considered | Rationale & Trade-off |
| :--- | :--- | :--- | :--- |
| **Monolith vs Microservices** | Modular Monolith | Microservices | Selected for transactional integrity across appointments and audit logs without distributed saga overhead. Can easily be extracted later. |
| **Slot Storage Model** | Dynamic Generation on-the-fly (`SlotGeneratorService`) | Pre-generating rows for every 30-min slot 90 days out | Pre-generating creates millions of dead database rows when doctor schedules change. Dynamic generation computes free slots in <15ms by subtracting booked appointments from availability rules. |
| **Double-Booking Prevention**| Redis Mutex + DB Partial Unique Index | Database row-level locking (`SELECT FOR UPDATE`) only | Redis lock fails fast (<2ms) without saturating DB connection pool during flash booking rush; DB partial unique index acts as the infallible backstop. |
| **Job Scheduling** | Redis BullMQ Delayed Jobs | Cron polling table every minute (`node-cron`) | Cron polling produces high database I/O and latency spikes. BullMQ delayed jobs trigger precisely at 24h/1h milestones and scale horizontally. |
