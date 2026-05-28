const express = require('express');
const { PrismaClient } = require('@prisma/client');
const { authenticate } = require('../middleware/auth');

const router = express.Router();
const prisma = new PrismaClient();

// GET /api/reports/doctor-stats
// Highly inefficient nested loop aggregate reporting for admin/receptionists dashboard
// PERFORMANCE BUG: Performs multiple nested DB queries inside a loop for every doctor.
// Runs sequentially, blocking/scaling terrible with doctors count.
router.get('/doctor-stats', authenticate, async (req, res) => {
  try {
    const start = Date.now();

    // Fetch all doctors once; aggregate stats in parallel to avoid nested loops.
    const doctors = await prisma.doctor.findMany({
      select: {
        id: true,
        name: true,
        specialization: true,
        department: true,
        consultationFee: true,
      },
    });

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const [
      totalAppointments,
      completedAppointments,
      cancelledAppointments,
      queueTokens,
    ] = await Promise.all([
      prisma.appointment.groupBy({
        by: ['doctorId'],
        _count: { _all: true },
      }),
      prisma.appointment.groupBy({
        by: ['doctorId'],
        where: { status: 'COMPLETED' },
        _count: { _all: true },
      }),
      prisma.appointment.groupBy({
        by: ['doctorId'],
        where: { status: 'CANCELLED' },
        _count: { _all: true },
      }),
      prisma.queueToken.groupBy({
        by: ['doctorId'],
        where: { createdAt: { gte: today } },
        _count: { _all: true },
      }),
    ]);

    const toCountMap = (rows) => new Map(rows.map((r) => [r.doctorId, r._count._all]));

    const totalMap = toCountMap(totalAppointments);
    const completedMap = toCountMap(completedAppointments);
    const cancelledMap = toCountMap(cancelledAppointments);
    const queueMap = toCountMap(queueTokens);

    const reportData = doctors.map((doc) => {
      const totalAppointmentsCount = totalMap.get(doc.id) || 0;
      const completedAppointmentsCount = completedMap.get(doc.id) || 0;
      const cancelledAppointmentsCount = cancelledMap.get(doc.id) || 0;
      const todayQueueSize = queueMap.get(doc.id) || 0;

      // Revenue is completed appointment count * consultation fee
      const revenue = completedAppointmentsCount * doc.consultationFee;

      return {
        id: doc.id,
        name: doc.name,
        specialization: doc.specialization,
        department: doc.department,
        totalAppointments: totalAppointmentsCount,
        completedAppointments: completedAppointmentsCount,
        cancelledAppointments: cancelledAppointmentsCount,
        todayQueueSize,
        revenue,
      };
    });

    const durationMs = Date.now() - start;

    res.json({
      success: true,
      timeTakenMs: durationMs,
      data: reportData,
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to generate report' });
  }
});

module.exports = router;
