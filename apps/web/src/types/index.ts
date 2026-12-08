export type Role = 'PATIENT' | 'DOCTOR' | 'ADMIN';

export interface User {
  id: string;
  email: string;
  role: Role;
  name: string;
  patientId?: string | null;
  doctorId?: string | null;
  verified?: boolean;
}

export interface Patient {
  id: string;
  userId: string;
  name: string;
  dob?: string | null;
  gender?: string | null;
  address?: string | null;
  bloodGroup?: string | null;
  emergencyContact?: string | null;
  user?: { email: string; phone?: string | null };
}

export interface Doctor {
  id: string;
  userId: string;
  name: string;
  specialization: string;
  qualifications: string;
  experienceYears: number;
  licenseNo: string;
  fee: number;
  clinicAddress: string;
  verified: boolean;
  rules?: AvailabilityRule[];
  exceptions?: AvailabilityException[];
}

export interface AvailabilityRule {
  id: string;
  doctorId: string;
  weekday: number; // 0 (Sun) to 6 (Sat)
  startTime: string; // HH:mm
  endTime: string;   // HH:mm
  slotMinutes: number;
}

export interface AvailabilityException {
  id: string;
  doctorId: string;
  date: string;
  isBlocked: boolean;
  startTime?: string | null;
  endTime?: string | null;
}

export interface Slot {
  startAt: string; // ISO UTC
  endAt: string;   // ISO UTC
  available: boolean;
}

export type AppointmentStatus =
  | 'BOOKED'
  | 'CONFIRMED'
  | 'RESCHEDULED'
  | 'CANCELLED'
  | 'COMPLETED'
  | 'NO_SHOW';

export interface Appointment {
  id: string;
  patientId: string;
  doctorId: string;
  startAt: string;
  endAt: string;
  status: AppointmentStatus;
  reason?: string | null;
  cancelledBy?: string | null;
  cancelReason?: string | null;
  doctor?: { id: string; name: string; specialization: string; fee: number; clinicAddress?: string };
  patient?: { id: string; name: string; user?: { phone?: string; email?: string } };
  medicalRecord?: MedicalRecord | null;
  prescription?: Prescription | null;
}

export interface MedicineItem {
  name: string;
  dosage: string;
  frequency: string;
  duration: string;
}

export interface Prescription {
  id: string;
  appointmentId: string;
  doctorId: string;
  patientId: string;
  medicines: MedicineItem[];
  instructions?: string | null;
  createdAt: string;
  doctor?: { name: string; specialization: string; clinicAddress?: string };
  patient?: { name: string; gender?: string; bloodGroup?: string };
  appointment?: { startAt: string };
}

export interface MedicalRecord {
  id: string;
  patientId: string;
  doctorId: string;
  appointmentId: string;
  diagnosis: string;
  notes: string;
  attachments?: string[];
  createdAt: string;
  doctor?: { name: string; specialization: string };
  patient?: { name: string };
  appointment?: { startAt: string; reason?: string };
}

export interface AuditLog {
  id: string;
  actorId?: string | null;
  action: string;
  entity: string;
  entityId: string;
  metadata?: any;
  createdAt: string;
  actor?: { id: string; email: string; role: string };
}
