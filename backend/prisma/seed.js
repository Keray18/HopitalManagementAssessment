const bcrypt = require('bcryptjs');
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function main() {
  const passwordHash = await bcrypt.hash('password123', 10);

  // Reset all relevant data for a clean test baseline
  await prisma.dailyDoctorTokenCounter.deleteMany();
  await prisma.queueToken.deleteMany();
  await prisma.appointment.deleteMany();
  await prisma.doctor.deleteMany();
  await prisma.patient.deleteMany();
  await prisma.user.deleteMany();

  const [admin, receptionist, doctorUser] = await Promise.all([
    prisma.user.create({
      data: {
        email: 'admin@haqms.com',
        password: passwordHash,
        name: 'System Admin',
        role: 'ADMIN',
      },
    }),
    prisma.user.create({
      data: {
        email: 'reception1@haqms.com',
        password: passwordHash,
        name: 'Reception One',
        role: 'RECEPTIONIST',
      },
    }),
    prisma.user.create({
      data: {
        email: 'doctor1@haqms.com',
        password: passwordHash,
        name: 'Dr. Gregory House',
        role: 'DOCTOR',
      },
    }),
  ]);

  const doctorOne = await prisma.doctor.create({
    data: {
      userId: doctorUser.id,
      name: 'Dr. Gregory House',
      specialization: 'Diagnostics',
      department: 'Internal Medicine',
      consultationFee: 150,
      experience: 14,
      startTime: '09:00',
      endTime: '17:00',
    },
  });

  const extraDoctors = await prisma.doctor.createMany({
    data: [
      {
        userId: admin.id,
        name: 'Dr. Meredith Grey',
        specialization: 'General Surgery',
        department: 'Surgery',
        consultationFee: 220,
        experience: 11,
        startTime: '10:00',
        endTime: '18:00',
      },
      {
        userId: receptionist.id,
        name: 'Dr. John Watson',
        specialization: 'Family Medicine',
        department: 'Primary Care',
        consultationFee: 100,
        experience: 8,
        startTime: '08:00',
        endTime: '16:00',
      },
    ],
    skipDuplicates: true,
  });

  void extraDoctors;

  const [clark, bruce, diana] = await Promise.all([
    prisma.patient.create({
      data: {
        name: 'Clark Kent',
        email: 'clark.kent@example.com',
        phoneNumber: '555-0101',
        age: 35,
        gender: 'Male',
        medicalHistory: null,
      },
    }),
    prisma.patient.create({
      data: {
        name: 'Bruce Wayne',
        email: 'bruce.wayne@example.com',
        phoneNumber: '555-0102',
        age: 40,
        gender: 'Male',
        medicalHistory: null,
      },
    }),
    prisma.patient.create({
      data: {
        name: 'Diana Prince',
        email: 'diana.prince@example.com',
        phoneNumber: '555-0103',
        age: 33,
        gender: 'Female',
        medicalHistory: 'Mild asthma diagnosed in adolescence.',
      },
    }),
  ]);

  const now = new Date();
  const plusThirty = new Date(now.getTime() + 30 * 60 * 1000);
  const plusSixty = new Date(now.getTime() + 60 * 60 * 1000);

  await prisma.appointment.createMany({
    data: [
      {
        patientId: clark.id,
        doctorId: doctorOne.id,
        appointmentDate: plusThirty,
        reason: 'General follow-up',
        status: 'PENDING',
      },
      {
        patientId: bruce.id,
        doctorId: doctorOne.id,
        appointmentDate: plusSixty,
        reason: 'Sleep consultation',
        status: 'PENDING',
      },
      {
        patientId: diana.id,
        doctorId: doctorOne.id,
        appointmentDate: new Date(now.getTime() - 24 * 60 * 60 * 1000),
        reason: 'Routine checkup',
        status: 'COMPLETED',
      },
    ],
  });

  console.log('Seed completed successfully.');
}

main()
  .catch((error) => {
    console.error('Seed failed:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
