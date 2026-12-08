# Low-Level Design (LLD): Doctor Appointment Management System

## 1. Database Architecture & Schema Design

### 1.1 Entity-Relationship (ER) Diagram (Mermaid)

```mermaid
erDiagram
    User ||--o| Patient : "has profile (ROLE=PATIENT)"
    User ||--o| Doctor : "has profile (ROLE=DOCTOR)"
    User ||--o{ Notification : "receives"
    User ||--o{ AuditLog : "acts in"

    Doctor ||--o{ AvailabilityRule : "defines weekly hours"
    Doctor ||--o{ AvailabilityException : "has leaves/exceptions"
    Doctor ||--o{ Appointment : "conducts"
    Doctor ||--o{ MedicalRecord : "writes"
    Doctor ||--o{ Prescription : "issues"

    Patient ||--o{ Appointment : "books"
    Patient ||--o{ MedicalRecord : "owns records"
    Patient ||--o{ Prescription : "receives"

    Appointment ||--o| MedicalRecord : "yields"
    Appointment ||--o| Prescription : "yields"

    User {
        string id PK "cuid/uuid"
        string email UK
        string phone
        string password_hash
        string role "PATIENT | DOCTOR | ADMIN"
        string status "ACTIVE | SUSPENDED"
        datetime created_at
        datetime updated_at
    }

    Patient {
        string id PK
        string user_id FK,UK
        string name
        datetime dob
        string gender "MALE | FEMALE | OTHER"
        string address
        string blood_group
        string emergency_contact
        datetime created_at
    }

    Doctor {
        string id PK
        string user_id FK,UK
        string name
        string specialization
        string qualifications
        int experience_years
        string license_no UK
        decimal fee
        string clinic_address
        boolean verified "Default false"
        datetime created_at
    }

    AvailabilityRule {
        string id PK
        string doctor_id FK
        int weekday "0=Sun, 1=Mon, ..., 6=Sat"
        string start_time "HH:mm e.g. 09:00"
        string end_time "HH:mm e.g. 17:00"
        int slot_minutes "Default 30"
    }

    AvailabilityException {
        string id PK
        string doctor_id FK
        date date "YYYY-MM-DD"
        boolean is_blocked "True if full day off"
        string start_time "Optional override"
        string end_time "Optional override"
    }

    Appointment {
        string id PK
        string patient_id FK
        string doctor_id FK
        datetime start_at "UTC ISO"
        datetime end_at "UTC ISO"
        string status "BOOKED | CONFIRMED | RESCHEDULED | CANCELLED | COMPLETED | NO_SHOW"
        string reason
        string cancelled_by "PATIENT | DOCTOR | ADMIN"
        string cancel_reason
        datetime created_at
        datetime updated_at
    }

    MedicalRecord {
        string id PK
        string patient_id FK
        string doctor_id FK
        string appointment_id FK,UK
        string diagnosis
        string notes "SOAP clinical notes"
        json attachments "Array of file URLs"
        datetime created_at
    }

    Prescription {
        string id PK
        string appointment_id FK,UK
        string doctor_id FK
        string patient_id FK
        json medicines "[{name, dosage, frequency, duration}]"
        string instructions
        datetime created_at
    }

    Notification {
        string id PK
        string user_id FK
        string type "REMINDER_24H | REMINDER_1H | BOOKING_CONFIRMATION | CANCELLED"
        string channel "EMAIL | SMS | IN_APP"
        json payload
        datetime scheduled_for
        datetime sent_at
        string status "PENDING | SENT | FAILED"
    }

    AuditLog {
        string id PK
        string actor_id FK
        string action "APPOINTMENT_CREATE | CANCEL | VERIFY_DOCTOR | etc"
        string entity "Appointment | Doctor | User"
        string entity_id
        json metadata "Request payload, diffs, client IP"
        datetime created_at
    }
```

### 1.2 Prisma Schema Specification

```prisma
datasource db {
  provider = "postgresql" // Compatible with PostgreSQL & SQLite
  url      = env("DATABASE_URL")
}

generator client {
  provider = "prisma-client-js"
}

enum Role {
  PATIENT
  DOCTOR
  ADMIN
}

enum UserStatus {
  ACTIVE
  SUSPENDED
}

enum Gender {
  MALE
  FEMALE
  OTHER
}

enum AppointmentStatus {
  BOOKED
  CONFIRMED
  RESCHEDULED
  CANCELLED
  COMPLETED
  NO_SHOW
}

enum NotificationStatus {
  PENDING
  SENT
  FAILED
}

model User {
  id            String         @id @default(cuid())
  email         String         @unique
  phone         String?
  passwordHash  String         @map("password_hash")
  role          Role           @default(PATIENT)
  status        UserStatus     @default(ACTIVE)
  createdAt     DateTime       @default(now()) @map("created_at")
  updatedAt     DateTime       @updatedAt @map("updated_at")

  patient       Patient?
  doctor        Doctor?
  notifications Notification[]
  auditLogs     AuditLog[]     @relation("ActorAuditLogs")

  @@map("users")
}

model Patient {
  id               String          @id @default(cuid())
  userId           String          @unique @map("user_id")
  name             String
  dob              DateTime?
  gender           Gender?
  address          String?
  bloodGroup       String?         @map("blood_group")
  emergencyContact String?         @map("emergency_contact")
  createdAt        DateTime        @default(now()) @map("created_at")

  user             User            @relation(fields: [userId], references: [id], onDelete: Cascade)
  appointments     Appointment[]
  medicalRecords   MedicalRecord[]
  prescriptions    Prescription[]

  @@map("patients")
}

model Doctor {
  id               String                  @id @default(cuid())
  userId           String                  @unique @map("user_id")
  name             String
  specialization   String
  qualifications   String
  experienceYears  Int                     @default(0) @map("experience_years")
  licenseNo        String                  @unique @map("license_no")
  fee              Float                   @default(0.0)
  clinicAddress    String                  @map("clinic_address")
  verified         Boolean                 @default(false)
  createdAt        DateTime                @default(now()) @map("created_at")

  user             User                    @relation(fields: [userId], references: [id], onDelete: Cascade)
  rules            AvailabilityRule[]
  exceptions       AvailabilityException[]
  appointments     Appointment[]
  medicalRecords   MedicalRecord[]
  prescriptions    Prescription[]

  @@index([specialization])
  @@index([verified])
  @@map("doctors")
}

model AvailabilityRule {
  id          String   @id @default(cuid())
  doctorId    String   @map("doctor_id")
  weekday     Int      // 0 (Sun) to 6 (Sat)
  startTime   String   @map("start_time") // "09:00"
  endTime     String   @map("end_time")   // "17:00"
  slotMinutes Int      @default(30) @map("slot_minutes")

  doctor      Doctor   @relation(fields: [doctorId], references: [id], onDelete: Cascade)

  @@index([doctorId, weekday])
  @@map("availability_rules")
}

model AvailabilityException {
  id        String   @id @default(cuid())
  doctorId  String   @map("doctor_id")
  date      DateTime // YYYY-MM-DD
  isBlocked Boolean  @default(true) @map("is_blocked")
  startTime String?  @map("start_time")
  endTime   String?  @map("end_time")

  doctor    Doctor   @relation(fields: [doctorId], references: [id], onDelete: Cascade)

  @@index([doctorId, date])
  @@map("availability_exceptions")
}

model Appointment {
  id           String            @id @default(cuid())
  patientId    String            @map("patient_id")
  doctorId     String            @map("doctor_id")
  startAt      DateTime          @map("start_at")
  endAt        DateTime          @map("end_at")
  status       AppointmentStatus @default(BOOKED)
  reason       String?
  cancelledBy  String?           @map("cancelled_by")
  cancelReason String?           @map("cancel_reason")
  createdAt    DateTime          @default(now()) @map("created_at")
  updatedAt    DateTime          @updatedAt @map("updated_at")

  patient       Patient        @relation(fields: [patientId], references: [id], onDelete: Cascade)
  doctor        Doctor         @relation(fields: [doctorId], references: [id], onDelete: Cascade)
  medicalRecord MedicalRecord?
  prescription  Prescription?

  @@index([patientId, startAt])
  @@index([doctorId, startAt])
  @@index([status])
  // Concurrency partial unique constraint:
  // In raw SQL migration:
  // CREATE UNIQUE INDEX uq_doctor_active_slot ON appointments (doctor_id, start_at) WHERE status != 'CANCELLED';
  @@map("appointments")
}

model MedicalRecord {
  id            String      @id @default(cuid())
  patientId     String      @map("patient_id")
  doctorId      String      @map("doctor_id")
  appointmentId String      @unique @map("appointment_id")
  diagnosis     String
  notes         String      // SOAP Clinical notes
  attachments   String?     // Stored as JSON string or URL list
  createdAt     DateTime    @default(now()) @map("created_at")

  patient       Patient     @relation(fields: [patientId], references: [id], onDelete: Cascade)
  doctor        Doctor      @relation(fields: [doctorId], references: [id], onDelete: Cascade)
  appointment   Appointment @relation(fields: [appointmentId], references: [id], onDelete: Cascade)

  @@index([patientId])
  @@map("medical_records")
}

model Prescription {
  id            String      @id @default(cuid())
  appointmentId String      @unique @map("appointment_id")
  doctorId      String      @map("doctor_id")
  patientId     String      @map("patient_id")
  medicines     String      // JSON string of [{name, dosage, frequency, duration}]
  instructions  String?
  createdAt     DateTime    @default(now()) @map("created_at")

  appointment   Appointment @relation(fields: [appointmentId], references: [id], onDelete: Cascade)
  doctor        Doctor      @relation(fields: [doctorId], references: [id], onDelete: Cascade)
  patient       Patient     @relation(fields: [patientId], references: [id], onDelete: Cascade)

  @@index([patientId])
  @@map("prescriptions")
}

model Notification {
  id           String             @id @default(cuid())
  userId       String             @map("user_id")
  type         String             // "REMINDER_24H" | "REMINDER_1H" | "BOOKING_CONFIRMATION"
  channel      String             // "EMAIL" | "SMS" | "IN_APP"
  payload      String             // JSON string
  scheduledFor DateTime           @map("scheduled_for")
  sentAt       DateTime?          @map("sent_at")
  status       NotificationStatus @default(PENDING)

  user         User               @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@index([status, scheduledFor])
  @@map("notifications")
}

model AuditLog {
  id        String   @id @default(cuid())
  actorId   String?  @map("actor_id")
  action    String
  entity    String
  entityId  String   @map("entity_id")
  metadata  String?  // JSON string
  createdAt DateTime @default(now()) @map("created_at")

  actor     User?    @relation("ActorAuditLogs", fields: [actorId], references: [id], onDelete: SetNull)

  @@index([entity, entityId])
  @@index([actorId])
  @@map("audit_logs")
}
```

---

## 2. API Design & OpenAPI Endpoint Catalog

| Module | Method | Path | Allowed Roles | Request DTO | Response Schema | HTTP Error Codes |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Auth** | `POST` | `/api/v1/auth/register` | Public | `RegisterDto` `{ email, password, role, name, phone, specialization?, licenseNo?, fee?, clinicAddress? }` | `{ accessToken, refreshToken, user }` | 400 (Validation), 409 (Email exists) |
| **Auth** | `POST` | `/api/v1/auth/login` | Public | `LoginDto` `{ email, password }` | `{ accessToken, refreshToken, user }` | 401 (Invalid credentials) |
| **Auth** | `POST` | `/api/v1/auth/refresh` | Public | `RefreshTokenDto` `{ refreshToken }` | `{ accessToken, refreshToken }` | 401 (Invalid/expired token) |
| **Auth** | `POST` | `/api/v1/auth/logout` | Authenticated | None | `{ success: true }` | 401 |
| **Patient** | `GET` | `/api/v1/patients/me` | `PATIENT` | None | `PatientProfileResponseDto` | 401, 404 |
| **Patient** | `PUT` | `/api/v1/patients/me` | `PATIENT` | `UpdatePatientDto` `{ name, dob, gender, address, bloodGroup, emergencyContact }` | `PatientProfileResponseDto` | 400, 401 |
| **Patient** | `GET` | `/api/v1/patients/me/records`| `PATIENT` | Query: `{ page, limit }` | `{ records: MedicalRecord[], total }` | 401 |
| **Doctor** | `GET` | `/api/v1/doctors` | Public / All | Query: `{ search, specialization, minFee, maxFee, verified, page, limit }` | `{ doctors: DoctorItemDto[], total, page, totalPages }` | 400 |
| **Doctor** | `GET` | `/api/v1/doctors/:id` | Public / All | Param: `id` | `DoctorDetailDto` (bio, fee, schedule summary) | 404 |
| **Doctor** | `GET` | `/api/v1/doctors/:id/slots` | Public / All | Param: `id`, Query: `{ date: "YYYY-MM-DD" }` | `{ date, slots: SlotDto[] [{ startAt, endAt, available }] }` | 400, 404 |
| **Doctor** | `PUT` | `/api/v1/doctors/me` | `DOCTOR` | `UpdateDoctorDto` `{ specialization, qualifications, experienceYears, fee, clinicAddress }`| `DoctorDetailDto` | 400, 401, 403 |
| **Doctor** | `GET` | `/api/v1/doctors/me/calendar`| `DOCTOR` | Query: `{ from: string, to: string }` | `{ appointments: AppointmentCalendarDto[] }` | 401, 403 |
| **Availability**| `GET` | `/api/v1/doctors/me/availability` | `DOCTOR` | None | `{ rules: AvailabilityRule[], exceptions: AvailabilityException[] }` | 401, 403 |
| **Availability**| `POST` | `/api/v1/doctors/me/availability/rules` | `DOCTOR` | `CreateRuleDto` `{ weekday, startTime, endTime, slotMinutes }` | `AvailabilityRule` | 400, 401, 403 |
| **Availability**| `DELETE`| `/api/v1/doctors/me/availability/rules/:id` | `DOCTOR` | Param: `id` | `{ success: true }` | 404 |
| **Availability**| `POST` | `/api/v1/doctors/me/availability/exceptions` | `DOCTOR` | `CreateExceptionDto` `{ date, isBlocked, startTime?, endTime? }` | `AvailabilityException` | 400, 401, 403 |
| **Availability**| `DELETE`| `/api/v1/doctors/me/availability/exceptions/:id` | `DOCTOR`| Param: `id` | `{ success: true }` | 404 |
| **Appointment** | `POST` | `/api/v1/appointments` | `PATIENT` | `BookAppointmentDto` `{ doctorId, startAt, reason }` | `AppointmentResponseDto` | 400, 409 (Double booking/Slot taken) |
| **Appointment** | `GET` | `/api/v1/appointments` | Authenticated | Query: `{ status?, page, limit }` (Scoped to patient's or doctor's own) | `{ items: AppointmentResponseDto[], total }` | 401 |
| **Appointment** | `PATCH`| `/api/v1/appointments/:id/reschedule` | `PATIENT`, `DOCTOR` | `RescheduleDto` `{ newStartAt, reason }` | `AppointmentResponseDto` | 400, 403, 409, 422 (Cutoff passed) |
| **Appointment** | `PATCH`| `/api/v1/appointments/:id/cancel` | `PATIENT`, `DOCTOR`, `ADMIN` | `CancelAppointmentDto` `{ reason }` | `AppointmentResponseDto` | 400, 403, 422 (Cutoff passed) |
| **Appointment** | `PATCH`| `/api/v1/appointments/:id/status` | `DOCTOR`, `ADMIN` | `UpdateStatusDto` `{ status: "CONFIRMED" | "COMPLETED" | "NO_SHOW" }` | `AppointmentResponseDto` | 400, 403, 422 (Illegal transition) |
| **Clinical** | `POST` | `/api/v1/appointments/:id/records` | `DOCTOR` | `CreateMedicalRecordDto` `{ diagnosis, notes, attachments? }` | `MedicalRecordDto` | 403 (Not assigned doctor), 404, 409 |
| **Clinical** | `GET` | `/api/v1/appointments/:id/records` | `PATIENT`, `DOCTOR` | Param: `id` | `MedicalRecordDto` | 403 (Unauthorized viewer), 404 |
| **Clinical** | `POST` | `/api/v1/appointments/:id/prescriptions` | `DOCTOR` | `CreatePrescriptionDto` `{ medicines: MedicineItemDto[], instructions }` | `PrescriptionDto` | 403 (Not assigned doctor), 404, 409 |
| **Clinical** | `GET` | `/api/v1/appointments/:id/prescriptions` | `PATIENT`, `DOCTOR` | Param: `id` | `PrescriptionDto` | 403, 404 |
| **Admin** | `PATCH`| `/api/v1/admin/doctors/:id/verify` | `ADMIN` | `VerifyDoctorDto` `{ verified: boolean }` | `{ id, verified: boolean }` | 401, 403, 404 |
| **Admin** | `GET` | `/api/v1/admin/users` | `ADMIN` | Query: `{ role?, status?, page, limit }` | `{ users: UserItemDto[], total }` | 401, 403 |
| **Admin** | `GET` | `/api/v1/admin/audit-logs` | `ADMIN` | Query: `{ entity?, actorId?, page, limit }` | `{ logs: AuditLogDto[], total }` | 401, 403 |

---

## 3. Backend Class Design & Slot Generation Engine

### 3.1 Class Diagram (Mermaid)

```mermaid
classDiagram
    class AppointmentsController {
        +book(req, dto: BookAppointmentDto)
        +findAll(req, query)
        +reschedule(req, id, dto: RescheduleDto)
        +cancel(req, id, dto: CancelAppointmentDto)
        +updateStatus(req, id, dto: UpdateStatusDto)
    }

    class AppointmentService {
        -prisma: PrismaService
        -slotLockService: SlotLockService
        -slotGeneratorService: SlotGeneratorService
        -reminderSchedulerService: ReminderSchedulerService
        -auditService: AuditService
        +bookAppointment(patientId, dto)
        +rescheduleAppointment(userId, role, apptId, dto)
        +cancelAppointment(userId, role, apptId, dto)
        +updateStatus(userId, role, apptId, status)
        +validateCutoff(startAt, cutoffHours)
        +validateStateTransition(currStatus, targetStatus)
    }

    class SlotLockService {
        -redisClient: Redis
        +acquireSlotLock(doctorId, startAt, ttlMs): Promise~boolean~
        +releaseSlotLock(doctorId, startAt, lockId): Promise~boolean~
    }

    class SlotGeneratorService {
        -prisma: PrismaService
        +getAvailableSlots(doctorId, date): Promise~SlotDto[]~
        -computeTimeIntervals(startTime, endTime, slotMinutes): string[]
        -filterExceptions(date, exceptions): RuleOverride
        -subtractBookedSlots(generatedSlots, bookedAppointments): SlotDto[]
    }

    class ReminderSchedulerService {
        -reminderQueue: Queue
        +scheduleReminders(appointmentId, startAt, patientEmail, doctorName)
        +cancelReminders(appointmentId)
        +rescheduleReminders(appointmentId, newStartAt)
    }

    class AvailabilityController {
        +getDoctorAvailability(req)
        +createRule(req, dto: CreateRuleDto)
        +deleteRule(req, id)
        +createException(req, dto: CreateExceptionDto)
        +deleteException(req, id)
    }

    AppointmentsController --> AppointmentService
    AppointmentService --> SlotLockService
    AppointmentService --> SlotGeneratorService
    AppointmentService --> ReminderSchedulerService
    AvailabilityController --> SlotGeneratorService
```

### 3.2 Slot Generator Algorithm (`SlotGeneratorService`)
Let target consultation date be $D$ (local calendar day):
1. **Determine Day of Week**: $W = \text{weekday}(D) \in [0, 6]$.
2. **Fetch Availability Rules**: Query `AvailabilityRule` where `doctorId = doc_id` and `weekday = W`. If none found $\implies$ Doctor not working this day, return `[]`.
3. **Fetch Availability Exceptions**: Query `AvailabilityException` where `doctorId = doc_id` and `date = D`.
   - If `exception.isBlocked == true` $\implies$ Doctor is on leave/off, return `[]`.
   - If `exception.isBlocked == false` and override times present $\implies$ Replace working hours with exception `[startTime, endTime]`.
4. **Discretize Interval into Time Slots**:
   - For rule interval $[T_{\text{start}}, T_{\text{end}}]$ with duration $M_{\text{slot}}$ (e.g., 30 mins):
   $$\text{Slot}_i = [T_i, T_i + M_{\text{slot}}] \quad \forall T_i \in \{T_{\text{start}}, T_{\text{start}} + M_{\text{slot}}, \dots, T_{\text{end}} - M_{\text{slot}}\}$$
5. **Convert Slots to UTC**: Map each local time $\text{Slot}_i$ on date $D$ to ISO UTC timestamp $\text{UTC}(\text{Slot}_i)$.
6. **Fetch Existing Non-Cancelled Bookings**:
   - Query `Appointment` where `doctorId = doc_id` and `startAt >= StartOfDay_UTC` and `startAt < EndOfDay_UTC` and `status != CANCELLED`.
7. **Subtract Booked and Locked Slots**:
   - For each computed slot $S_i$:
     $$\text{available}(S_i) = \begin{cases} \text{false} & \text{if } \exists A \in \text{Appointments s.t. } A.\text{startAt} = S_i.\text{startAt} \lor \text{isLocked}(S_i) \\ \text{true} & \text{otherwise} \end{cases}$$
8. **Filter Past Slots**: If $D$ is today, mark slots where $S_i.\text{startAt} \le \text{now()}$ as unavailable.
9. Return slot array: `SlotDto[] { startAt, endAt, available }`.

---

## 4. Sequence Diagrams

### 4.1 Slot Booking with Concurrency Lock & DB Transaction

```mermaid
sequenceDiagram
    autonumber
    actor Patient as Patient Browser
    participant API as AppointmentsController
    participant Svc as AppointmentService
    participant Lock as Redis SlotLock
    participant DB as PostgreSQL (Prisma Tx)
    participant Queue as BullMQ ReminderQueue

    Patient->>API: POST /appointments { doctorId, startAt, reason }
    API->>Svc: bookAppointment(patientId, dto)
    
    Svc->>Lock: SET slot_lock:{docId}:{startAt} {uuid} NX PX 5000
    alt Lock Acquisition Failed (Key Exists)
        Lock-->>Svc: nil / Conflict
        Svc-->>API: Throw ConflictException (409)
        API-->>Patient: 409 Conflict: "Slot is currently being booked"
    else Lock Acquired Successfully
        Lock-->>Svc: OK
        Svc->>DB: prisma.$transaction(async tx => ...)
        DB->>DB: Check active booking for (doctorId, startAt)
        alt Conflicting Appointment Exists
            DB-->>Svc: Conflict detected
            Svc->>Lock: DEL slot_lock:{docId}:{startAt}
            Svc-->>API: Throw ConflictException (409)
            API-->>Patient: 409 Conflict: "Slot already reserved"
        else Slot is Clear
            DB->>DB: INSERT into appointments (BOOKED status)
            DB->>DB: INSERT into audit_logs (APPOINTMENT_CREATE)
            DB-->>Svc: Appointment Created
            Svc->>Lock: DEL slot_lock:{docId}:{startAt}
            Svc->>Queue: Enqueue Reminder (24h before & 1h before)
            Svc-->>API: Return AppointmentResponseDto
            API-->>Patient: 201 Created { id, startAt, status: "BOOKED" }
        end
    end
```

### 4.2 Rescheduling Flow with Atomic Slot Swapping

```mermaid
sequenceDiagram
    autonumber
    actor User as Patient / Doctor
    participant API as AppointmentsController
    participant Svc as AppointmentService
    participant Lock as Redis SlotLock
    participant DB as PostgreSQL (Prisma Tx)
    participant Queue as BullMQ

    User->>API: PATCH /appointments/:id/reschedule { newStartAt, reason }
    API->>Svc: rescheduleAppointment(userId, role, id, dto)
    
    Svc->>DB: Find existing appointment
    DB-->>Svc: appt (startAt: oldStartAt, status: BOOKED)
    
    Svc->>Svc: Check Cutoff Window (e.g. must be > 4 hours before oldStartAt)
    alt Cutoff Window Expired
        Svc-->>API: 422 Unprocessable: "Cannot reschedule within 4 hours of appointment"
        API-->>User: 422 Cutoff Violation
    else Cutoff Valid
        Svc->>Lock: Acquire Lock on newStartAt
        alt New Slot Locked/Taken
            Svc-->>API: 409 Conflict: "New slot is unavailable"
        else New Slot Free
            Svc->>DB: prisma.$transaction(async tx => ...)
            DB->>DB: Verify newStartAt not taken by another appointment
            DB->>DB: UPDATE appointment SET startAt=newStartAt, status='RESCHEDULED'
            DB->>DB: INSERT audit_log
            DB-->>Svc: Transaction Committed
            Svc->>Lock: Release Lock
            Svc->>Queue: Reschedule reminders for newStartAt
            Svc-->>API: 200 OK (Updated appointment)
            API-->>User: 200 OK
        end
    end
```

### 4.3 Cancellation Flow with Cutoff Window Enforcement

```mermaid
sequenceDiagram
    autonumber
    actor User as Patient / Doctor / Admin
    participant API as AppointmentsController
    participant Svc as AppointmentService
    participant DB as PostgreSQL
    participant Queue as BullMQ

    User->>API: PATCH /appointments/:id/cancel { reason }
    API->>Svc: cancelAppointment(userId, role, id, dto)
    
    Svc->>DB: Query appointment
    DB-->>Svc: appt
    
    opt Role is PATIENT
        Svc->>Svc: Validate Cancellation Cutoff (e.g. > 2 hours before startAt)
    end
    
    Svc->>DB: UPDATE appointment SET status='CANCELLED', cancelledBy=role, cancelReason=reason
    DB-->>Svc: Updated Record (Old slot automatically freed for booking)
    Svc->>Queue: Remove pending reminder jobs
    Svc->>DB: INSERT audit_log (APPOINTMENT_CANCELLED)
    Svc-->>API: 200 OK
    API-->>User: 200 OK { status: "CANCELLED" }
```

### 4.4 Reminder Dispatch via BullMQ

```mermaid
sequenceDiagram
    autonumber
    participant Queue as BullMQ ReminderQueue
    participant Worker as ReminderWorker
    participant DB as PostgreSQL
    participant Gateway as Email/SMS Gateway

    Queue->>Worker: Job fired (24h or 1h before startAt)
    Worker->>DB: Query appointment(id)
    DB-->>Worker: appt
    
    alt Status == 'CANCELLED' or 'COMPLETED'
        Worker->>Worker: Discard job silently (idempotent no-op)
    else Status in ['BOOKED', 'CONFIRMED', 'RESCHEDULED']
        Worker->>Gateway: Send Email/SMS ("Your appointment with Dr. X is in 24h")
        Gateway-->>Worker: 200 Dispatched
        Worker->>DB: INSERT Notification record (status='SENT')
    end
```

### 4.5 Doctor Writing Clinical Record & Structured Prescription

```mermaid
sequenceDiagram
    autonumber
    actor Doctor as Doctor Client
    participant API as ClinicalController
    participant Svc as ClinicalService
    participant DB as PostgreSQL

    Doctor->>API: POST /appointments/:id/prescriptions { medicines: [...], instructions }
    API->>Svc: writePrescription(doctorId, appointmentId, dto)
    
    Svc->>DB: Query appointment(appointmentId)
    DB-->>Svc: appt (patientId, doctorId, status)
    
    Svc->>Svc: Verify caller doctorId === appt.doctorId
    alt Doctor ID Mismatch
        Svc-->>API: 403 Forbidden: "Only the treating doctor can write clinical records"
        API-->>Doctor: 403 Forbidden
    else Verification Passed
        Svc->>DB: prisma.$transaction:
        DB->>DB: INSERT into prescriptions
        DB->>DB: UPDATE appointment SET status = 'COMPLETED' (if currently confirmed)
        DB->>DB: INSERT audit_log (PRESCRIPTION_CREATED)
        DB-->>Svc: Prescription saved
        Svc-->>API: 201 Created { prescriptionId, ... }
        API-->>Doctor: 201 Created
    end
```

---

## 5. Concurrency & Business Rules

### 5.1 Concurrency Architecture
1. **Redis Mutex Slot Lock**: Key `slot_lock:{doctorId}:{startAt}`, TTL 5000ms. Fails immediately if parallel requests try booking the exact same doctor and slot.
2. **Database Transaction Isolation**: `READ COMMITTED` with partial unique index `(doctor_id, start_at) WHERE status != 'CANCELLED'`.
3. **Reschedule Atomicity**: The release of the old slot and reservation of the new slot occur strictly inside a single database transaction, ensuring no intermediate loss of booking if the new slot fails validation.

### 5.2 Appointment State Machine

```mermaid
stateDiagram-v2
    [*] --> BOOKED : Patient Books Slot
    BOOKED --> CONFIRMED : Doctor Confirms
    BOOKED --> RESCHEDULED : Patient / Doctor Reschedules (> Cutoff)
    RESCHEDULED --> CONFIRMED : Doctor Confirms
    BOOKED --> CANCELLED : Cancelled (> Cutoff)
    CONFIRMED --> CANCELLED : Cancelled (> Cutoff)
    CONFIRMED --> COMPLETED : Consultation Completed & Prescription Written
    CONFIRMED --> NO_SHOW : Patient Failed to Attend
    COMPLETED --> [*]
    CANCELLED --> [*]
    NO_SHOW --> [*]
```

#### Transition Validation Rules:
- `BOOKED` $\to$ `CONFIRMED`, `RESCHEDULED`, `CANCELLED`
- `CONFIRMED` $\to$ `COMPLETED`, `NO_SHOW`, `CANCELLED`, `RESCHEDULED`
- `RESCHEDULED` $\to$ `CONFIRMED`, `CANCELLED`
- Terminal States: `COMPLETED`, `CANCELLED`, `NO_SHOW` (no transitions allowed once in terminal state).

### 5.3 Cancellation & Rescheduling Cutoff SLA
- **Patient Cutoff Window**: Configurable via `APPOINTMENT_CANCEL_CUTOFF_HOURS` (Default: **2 hours** before `start_at`).
- If current time $> \text{start\_at} - 2\text{h}$, rejection with HTTP 422: `"Cancellation/Rescheduling window has closed"`.
- **Doctor / Admin Privilege**: Doctor or Admin may cancel with justification at any point prior to completion.

### 5.4 Privacy & Ownership Authorization Matrix
- **Patient**: May only read their own appointments, medical records, and prescriptions (`WHERE patientId = caller.patientId`).
- **Doctor**: May read appointments assigned to them; may **only** write medical records/prescriptions for patients with whom they have an active or completed appointment (`appt.doctorId === caller.doctorId`).
- **Admin**: Read-only oversight on all appointments and audit logs; doctor verification rights.

---

## 6. Frontend Architecture & Design Specification

### 6.1 Directory Structure (`/apps/web/src`)

```
apps/web/src/
├── api/
│   ├── client.ts             # Axios / Fetch client with JWT interceptor & refresh token loop
│   ├── auth.api.ts           # Login, register, refresh, logout
│   ├── doctors.api.ts        # Search, details, availability slots
│   ├── appointments.api.ts   # Booking, reschedule, cancel, status
│   ├── records.api.ts        # Medical records & prescriptions
│   └── admin.api.ts          # Doctor verification, users, audit logs
├── components/
│   ├── common/
│   │   ├── Button.tsx        # Styled buttons (primary, secondary, danger, ghost)
│   │   ├── Input.tsx         # Validated inputs with error messages
│   │   ├── Modal.tsx         # Accessible overlay dialogs
│   │   ├── Badge.tsx         # Status pill badges (BOOKED, CONFIRMED, etc.)
│   │   └── Skeleton.tsx      # Skeleton loaders for slots & doctor cards
│   ├── layout/
│   │   ├── AppLayout.tsx     # Shell with top navbar & dynamic sidebar
│   │   ├── Navbar.tsx        # Brand logo, profile menu, role badge, logout
│   │   └── Sidebar.tsx       # Role-dependent links
│   └── clinical/
│       ├── SlotPicker.tsx    # Interactive calendar + time slot selection grid
│       ├── DoctorCard.tsx    # Profile card with rating, fee, badges
│       └── PrescriptionBuilder.tsx # Medicine row repeater
├── context/
│   └── AuthContext.tsx       # Auth token, current user, role helpers
├── hooks/
│   ├── useAppointments.ts    # React Query hooks with cache invalidation
│   ├── useDoctors.ts         # Doctor search & slot query hooks
│   └── useDebounce.ts        # Search input debouncer
├── pages/
│   ├── auth/
│   │   ├── LoginPage.tsx
│   │   └── RegisterPage.tsx
│   ├── patient/
│   │   ├── PatientDashboard.tsx
│   │   ├── DoctorSearchPage.tsx
│   │   ├── DoctorProfilePage.tsx
│   │   ├── MyAppointmentsPage.tsx
│   │   └── MyRecordsPage.tsx
│   ├── doctor/
│   │   ├── DoctorDashboard.tsx
│   │   ├── DoctorCalendarPage.tsx
│   │   ├── AvailabilityManagerPage.tsx
│   │   └── ConsultationPage.tsx  # Prescription & clinical notes writer
│   └── admin/
│       ├── AdminDashboard.tsx
│       ├── DoctorVerificationPage.tsx
│       └── AuditLogsPage.tsx
├── routes/
│   ├── AppRoutes.tsx         # Route tree definition
│   └── ProtectedRoute.tsx    # Role guard wrapper
├── styles/
│   └── index.css             # Tailwind directives & theme variables
└── App.tsx
```

### 6.2 Route Map & Role Guard Matrix

| Route Path | View / Component | Roles Allowed | Description |
| :--- | :--- | :--- | :--- |
| `/login` | `LoginPage` | Public | Authentication |
| `/register` | `RegisterPage` | Public | Registration tabs for Patient & Doctor |
| `/patient/dashboard` | `PatientDashboard` | `PATIENT` | Metrics, upcoming bookings, quick search |
| `/patient/doctors` | `DoctorSearchPage` | `PATIENT` | Filter by specialization, fee, availability |
| `/patient/doctors/:id` | `DoctorProfilePage` | `PATIENT` | Doctor details & embedded `SlotPicker` |
| `/patient/appointments` | `MyAppointmentsPage` | `PATIENT` | List, reschedule modal, cancel modal |
| `/patient/records` | `MyRecordsPage` | `PATIENT` | Medical history & digital prescriptions |
| `/doctor/dashboard` | `DoctorDashboard` | `DOCTOR` | Today's patient queue, quick actions |
| `/doctor/calendar` | `DoctorCalendarPage` | `DOCTOR` | Day & Week schedule views |
| `/doctor/availability` | `AvailabilityManagerPage`| `DOCTOR` | Weekly working hours & exception dates |
| `/doctor/consultation/:id`| `ConsultationPage` | `DOCTOR` | Clinical notes & prescription writer |
| `/admin/doctors` | `DoctorVerificationPage`| `ADMIN` | License verification & approval queue |
| `/admin/users` | `UserManagementPage` | `ADMIN` | User account lifecycle & suspension |
| `/admin/audit-logs` | `AuditLogsPage` | `ADMIN` | System compliance audit log viewer |
