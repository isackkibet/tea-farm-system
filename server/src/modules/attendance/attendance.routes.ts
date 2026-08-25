import { Router } from 'express';
import { authenticate, requireRole } from '../../middleware/auth.js';
import { prisma } from '../../lib/prisma.js';
import { ApiError } from '../../lib/api-error.js';
import { checkFarmAccess } from '../../middleware/farm-access.js';

const router = Router();

router.use(authenticate);

// Check in a worker
router.post('/check-in', requireRole('FARMER', 'ADMIN', 'MANAGER'), async (req, res, next) => {
  try {
    const { workerId, date, status, notes, fieldId } = req.body;
    if (!workerId) throw ApiError.badRequest('workerId is required');

    const worker = await prisma.farmWorker.findUnique({
      where: { id: workerId },
      include: { farm: true },
    });
    if (!worker) throw ApiError.notFound('Worker not found');

    const access = await checkFarmAccess(req.user!.id, worker.farmId);
    if (!access || !access.permissions.canManageAttendance) throw ApiError.forbidden('Not your farm');

    if (fieldId) {
      const field = await prisma.farmField.findFirst({
        where: { id: fieldId, farmId: worker.farmId },
      });
      if (!field) throw ApiError.notFound('Field not found on this farm');
    }

    const attendanceDate = date ? new Date(date) : new Date();
    attendanceDate.setHours(0, 0, 0, 0);

    const attendance = await prisma.attendance.upsert({
      where: {
        workerId_date: { workerId, date: attendanceDate },
      },
      update: {
        status: status ?? 'PRESENT',
        checkInTime: new Date(),
        notes,
        ...(fieldId ? { fieldId } : {}),
      },
      create: {
        workerId,
        fieldId: fieldId ?? null,
        date: attendanceDate,
        status: status ?? 'PRESENT',
        checkInTime: new Date(),
        notes,
      },
    });

    res.json({ attendance });
  } catch (err) {
    next(err);
  }
});

// Check out a worker
router.post('/check-out', requireRole('FARMER', 'ADMIN', 'MANAGER'), async (req, res, next) => {
  try {
    const { workerId, date } = req.body;
    if (!workerId) throw ApiError.badRequest('workerId is required');

    const worker = await prisma.farmWorker.findUnique({
      where: { id: workerId },
      include: { farm: true },
    });
    if (!worker) throw ApiError.notFound('Worker not found');

    const access = await checkFarmAccess(req.user!.id, worker.farmId);
    if (!access || !access.permissions.canManageAttendance) throw ApiError.forbidden('Not your farm');

    const attendanceDate = date ? new Date(date) : new Date();
    attendanceDate.setHours(0, 0, 0, 0);

    const existing = await prisma.attendance.findUnique({
      where: { workerId_date: { workerId, date: attendanceDate } },
    });
    if (!existing) throw ApiError.notFound('No check-in record for today');

    const hoursWorked = existing.checkInTime
      ? (Date.now() - existing.checkInTime.getTime()) / (1000 * 60 * 60)
      : 0;

    const attendance = await prisma.attendance.update({
      where: { workerId_date: { workerId, date: attendanceDate } },
      data: {
        checkOutTime: new Date(),
        hoursWorked: Math.round(hoursWorked * 100) / 100,
      },
    });

    res.json({ attendance });
  } catch (err) {
    next(err);
  }
});

// Bulk check-in
router.post('/bulk', requireRole('FARMER', 'ADMIN', 'MANAGER'), async (req, res, next) => {
  try {
    const { workerIds, date, status, fieldId } = req.body;
    if (!workerIds?.length) throw ApiError.badRequest('workerIds array is required');

    const attendanceDate = date ? new Date(date) : new Date();
    attendanceDate.setHours(0, 0, 0, 0);

    const results = await Promise.all(
      workerIds.map((workerId: string) =>
        prisma.attendance.upsert({
          where: { workerId_date: { workerId, date: attendanceDate } },
          update: { status: status ?? 'PRESENT', checkInTime: new Date(), ...(fieldId ? { fieldId } : {}) },
          create: {
            workerId,
            fieldId: fieldId ?? null,
            date: attendanceDate,
            status: status ?? 'PRESENT',
            checkInTime: new Date(),
          },
        })
      )
    );

    res.json({ attendance: results, count: results.length });
  } catch (err) {
    next(err);
  }
});

// List attendance for a farm on a date
router.get('/', async (req, res, next) => {
  try {
    const farmId = String(req.query.farmId);
    const date = req.query.date;
    const from = req.query.from;
    const to = req.query.to;
    const fieldId = req.query.fieldId as string | undefined;
    if (!farmId) throw ApiError.badRequest('farmId is required');

    const access = await checkFarmAccess(req.user!.id, farmId);
    if (!access) throw ApiError.forbidden('Not your farm');

    const dateFilter: Record<string, unknown> = {};
    if (date) {
      const d = new Date(date as string);
      d.setHours(0, 0, 0, 0);
      dateFilter.date = d;
    } else {
      if (from) dateFilter.gte = new Date(from as string);
      if (to) dateFilter.lte = new Date(to as string);
    }

    const attendance = await prisma.attendance.findMany({
      where: {
        worker: { farmId },
        ...(fieldId ? { fieldId } : {}),
        ...(Object.keys(dateFilter).length > 0
          ? { date: dateFilter as any }
          : {}),
      },
      include: {
        worker: { select: { id: true, name: true, role: true } },
        field: { select: { id: true, name: true } },
      },
      orderBy: [{ date: 'desc' }, { worker: { name: 'asc' } }],
      take: 200,
    });

    res.json({ attendance });
  } catch (err) {
    next(err);
  }
});

export default router;
