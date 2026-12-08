"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const client_1 = require("@prisma/client");
const bcrypt = require("bcryptjs");
const prisma = new client_1.PrismaClient();
async function main() {
    console.log('--- Clearing previous seed data ---');
    await prisma.auditLog.deleteMany({});
    await prisma.notification.deleteMany({});
    await prisma.prescription.deleteMany({});
    await prisma.medicalRecord.deleteMany({});
    await prisma.appointment.deleteMany({});
    await prisma.availabilityException.deleteMany({});
    await prisma.availabilityRule.deleteMany({});
    await prisma.doctor.deleteMany({});
    await prisma.patient.deleteMany({});
    await prisma.user.deleteMany({});
    const passwordHash = await bcrypt.hash('Password123!', 10);
    console.log('--- Seeding Admin ---');
    const adminUser = await prisma.user.create({
        data: {
            email: 'admin@medicare.com',
            phone: '+1-800-555-0100',
            passwordHash,
            role: 'ADMIN',
            status: 'ACTIVE',
        },
    });
    console.log('--- Seeding Doctors ---');
    const doc1User = await prisma.user.create({
        data: {
            email: 'priya.sharma@medicare.com',
            phone: '+1-555-1001',
            passwordHash,
            role: 'DOCTOR',
            status: 'ACTIVE',
        },
    });
    const doc1 = await prisma.doctor.create({
        data: {
            userId: doc1User.id,
            name: 'Dr. Priya Sharma',
            specialization: 'Cardiology',
            qualifications: 'MD (Cardiology), FACC',
            experienceYears: 14,
            licenseNo: 'MCI-CARD-98431',
            fee: 150,
            clinicAddress: 'Apollo Heart Institute, Suite 402, New Delhi',
            verified: true,
            rules: {
                create: [
                    { weekday: 1, startTime: '09:00', endTime: '17:00', slotMinutes: 30 },
                    { weekday: 2, startTime: '09:00', endTime: '17:00', slotMinutes: 30 },
                    { weekday: 3, startTime: '09:00', endTime: '17:00', slotMinutes: 30 },
                    { weekday: 4, startTime: '09:00', endTime: '17:00', slotMinutes: 30 },
                    { weekday: 5, startTime: '09:00', endTime: '17:00', slotMinutes: 30 },
                ],
            },
        },
    });
    const doc2User = await prisma.user.create({
        data: {
            email: 'arjun.patel@medicare.com',
            phone: '+1-555-1002',
            passwordHash,
            role: 'DOCTOR',
            status: 'ACTIVE',
        },
    });
    const doc2 = await prisma.doctor.create({
        data: {
            userId: doc2User.id,
            name: 'Dr. Arjun Patel',
            specialization: 'Dermatology',
            qualifications: 'MD (Dermatology, Venereology & Leprosy)',
            experienceYears: 9,
            licenseNo: 'MCI-DERM-77120',
            fee: 110,
            clinicAddress: 'Skin & Aesthetics Center, Mumbai',
            verified: true,
            rules: {
                create: [
                    { weekday: 1, startTime: '10:00', endTime: '18:00', slotMinutes: 30 },
                    { weekday: 2, startTime: '10:00', endTime: '18:00', slotMinutes: 30 },
                    { weekday: 3, startTime: '10:00', endTime: '18:00', slotMinutes: 30 },
                    { weekday: 4, startTime: '10:00', endTime: '18:00', slotMinutes: 30 },
                    { weekday: 6, startTime: '10:00', endTime: '14:00', slotMinutes: 30 },
                ],
            },
            exceptions: {
                create: [
                    {
                        date: new Date('2026-10-15T00:00:00.000Z'),
                        isBlocked: true,
                    },
                ],
            },
        },
    });
    const doc3User = await prisma.user.create({
        data: {
            email: 'ananya.iyer@medicare.com',
            phone: '+1-555-1003',
            passwordHash,
            role: 'DOCTOR',
            status: 'ACTIVE',
        },
    });
    const doc3 = await prisma.doctor.create({
        data: {
            userId: doc3User.id,
            name: 'Dr. Ananya Iyer',
            specialization: 'Pediatrics',
            qualifications: 'MD (Pediatrics), DNB (Pediatrics)',
            experienceYears: 12,
            licenseNo: 'MCI-PED-55209',
            fee: 125,
            clinicAddress: 'Rainbow Children Health Clinic, Bengaluru',
            verified: true,
            rules: {
                create: [
                    { weekday: 1, startTime: '09:00', endTime: '16:00', slotMinutes: 30 },
                    { weekday: 2, startTime: '09:00', endTime: '16:00', slotMinutes: 30 },
                    { weekday: 3, startTime: '09:00', endTime: '16:00', slotMinutes: 30 },
                    { weekday: 5, startTime: '09:00', endTime: '16:00', slotMinutes: 30 },
                ],
            },
        },
    });
    console.log('--- Seeding Patients ---');
    const p1User = await prisma.user.create({
        data: {
            email: 'john.doe@patient.com',
            phone: '+1-555-2001',
            passwordHash,
            role: 'PATIENT',
            status: 'ACTIVE',
        },
    });
    const p1 = await prisma.patient.create({
        data: {
            userId: p1User.id,
            name: 'John Doe',
            dob: new Date('1990-05-15T00:00:00.000Z'),
            gender: 'MALE',
            address: '742 Evergreen Terrace, New Delhi',
            bloodGroup: 'O+',
            emergencyContact: '+1-555-9001 (Sister)',
        },
    });
    const p2User = await prisma.user.create({
        data: {
            email: 'sarah.jenkins@patient.com',
            phone: '+1-555-2002',
            passwordHash,
            role: 'PATIENT',
            status: 'ACTIVE',
        },
    });
    const p2 = await prisma.patient.create({
        data: {
            userId: p2User.id,
            name: 'Sarah Jenkins',
            dob: new Date('1985-08-22T00:00:00.000Z'),
            gender: 'FEMALE',
            address: '12 Marine Drive, Mumbai',
            bloodGroup: 'A+',
            emergencyContact: '+1-555-9002 (Husband)',
        },
    });
    const p3User = await prisma.user.create({
        data: {
            email: 'michael.chen@patient.com',
            phone: '+1-555-2003',
            passwordHash,
            role: 'PATIENT',
            status: 'ACTIVE',
        },
    });
    const p3 = await prisma.patient.create({
        data: {
            userId: p3User.id,
            name: 'Michael Chen',
            dob: new Date('1998-11-03T00:00:00.000Z'),
            gender: 'MALE',
            address: '88 MG Road, Bengaluru',
            bloodGroup: 'B+',
            emergencyContact: '+1-555-9003 (Father)',
        },
    });
    console.log('--- Seeding Appointments & Clinical Records ---');
    const pastStart = new Date('2026-09-20T10:00:00.000Z');
    const pastEnd = new Date('2026-09-20T10:30:00.000Z');
    const apptCompleted = await prisma.appointment.create({
        data: {
            patientId: p1.id,
            doctorId: doc1.id,
            startAt: pastStart,
            endAt: pastEnd,
            status: 'COMPLETED',
            reason: 'Routine cardiac health review & mild palpitations',
            medicalRecord: {
                create: {
                    patientId: p1.id,
                    doctorId: doc1.id,
                    diagnosis: 'Essential Hypertension (Stage 1), Sinus Rhythm',
                    notes: 'Patient reports occasional fatigue and elevated morning BP readings (138/88). Resting ECG normal. Advised lifestyle modifications and low-sodium diet.',
                    attachments: JSON.stringify(['https://storage.medicare.com/scans/ecg_report_0920.pdf']),
                },
            },
            prescription: {
                create: {
                    patientId: p1.id,
                    doctorId: doc1.id,
                    medicines: JSON.stringify([
                        {
                            name: 'Telmisartan 40mg',
                            dosage: '1 tablet',
                            frequency: 'Once daily after breakfast',
                            duration: '30 days',
                        },
                        {
                            name: 'Aspirin 75mg',
                            dosage: '1 tablet',
                            frequency: 'Once daily after dinner',
                            duration: '30 days',
                        },
                    ]),
                    instructions: 'Check blood pressure every Sunday morning. Avoid excessive caffeine and reduce salt intake.',
                },
            },
        },
    });
    const nextStart = new Date(Date.now() + 86400000 * 2);
    nextStart.setUTCHours(10, 0, 0, 0);
    const nextEnd = new Date(nextStart.getTime() + 30 * 60000);
    await prisma.appointment.create({
        data: {
            patientId: p1.id,
            doctorId: doc2.id,
            startAt: nextStart,
            endAt: nextEnd,
            status: 'CONFIRMED',
            reason: 'Follow-up for eczema rash on forearm',
        },
    });
    const nextStart2 = new Date(Date.now() + 86400000 * 3);
    nextStart2.setUTCHours(11, 30, 0, 0);
    const nextEnd2 = new Date(nextStart2.getTime() + 30 * 60000);
    await prisma.appointment.create({
        data: {
            patientId: p2.id,
            doctorId: doc1.id,
            startAt: nextStart2,
            endAt: nextEnd2,
            status: 'BOOKED',
            reason: 'Annual cardiovascular assessment',
        },
    });
    const pastCancelledStart = new Date('2026-09-10T14:00:00.000Z');
    const pastCancelledEnd = new Date('2026-09-10T14:30:00.000Z');
    await prisma.appointment.create({
        data: {
            patientId: p3.id,
            doctorId: doc3.id,
            startAt: pastCancelledStart,
            endAt: pastCancelledEnd,
            status: 'CANCELLED',
            reason: 'Child seasonal allergies',
            cancelledBy: 'PATIENT',
            cancelReason: 'Family emergency, will reschedule next week',
        },
    });
    await prisma.auditLog.create({
        data: {
            actorId: adminUser.id,
            action: 'SYSTEM_SEED',
            entity: 'System',
            entityId: 'SEED_INITIAL',
            metadata: JSON.stringify({ message: 'Initial sample database seeded successfully' }),
        },
    });
    console.log('=== Database Seeding Complete ===');
    console.log('Admin: admin@medicare.com (Password123!)');
    console.log('Doctors: priya.sharma@medicare.com, arjun.patel@medicare.com, ananya.iyer@medicare.com');
    console.log('Patients: john.doe@patient.com, sarah.jenkins@patient.com, michael.chen@patient.com');
}
main()
    .catch((e) => {
    console.error('Seed error:', e);
    process.exit(1);
})
    .finally(async () => {
    await prisma.$disconnect();
});
//# sourceMappingURL=seed.js.map