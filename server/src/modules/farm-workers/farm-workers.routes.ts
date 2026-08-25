import { Router } from 'express';
import { authenticate, requireRole } from '../../middleware/auth.js';
import { prisma } from '../../lib/prisma.js';
import { ApiError } from '../../lib/api-error.js';
import { checkFarmAccess } from '../../middleware/farm-access.js';

const router = Router();

router.use(authenticate);

// List workers for a farm
router.get('/', async (req, res, next) => {
  try {
    const farmId = req.query.farmId as string;
    if (!farmId) throw ApiError.badRequest('farmId is required');

    const access = await checkFarmAccess(req.user!.id, farmId);
    if (!access) throw ApiError.forbidden('Not your farm');

    const workers = await prisma.farmWorker.findMany({
      where: { farmId },
      include: {
        _count: { select: { attendance: true, productions: true } },
      },
      orderBy: { name: 'asc' },
    });

    res.json({ workers });
  } catch (err) {
    next(err);
  }
});

// Create worker
router.post('/', requireRole('FARMER', 'ADMIN', 'MANAGER'), async (req, res, next) => {
  try {
    const { farmId, name, phone, role, payPerKg, dailyRate } = req.body;
    if (!farmId || !name) throw ApiError.badRequest('farmId and name are required');

    const access = await checkFarmAccess(req.user!.id, farmId);
    if (!access || !access.permissions.canManageWorkers) throw ApiError.forbidden('Not your farm');

    const worker = await prisma.farmWorker.create({
      data: {
        farmId,
        name,
        phone: phone ?? null,
        role: role ?? 'PLUCKER',
        payPerKg: payPerKg ?? 0,
        dailyRate: dailyRate ?? null,
      },
    });

    res.json({ worker });
  } catch (err) {
    next(err);
  }
});

// Update worker
router.patch('/:id', requireRole('FARMER', 'ADMIN', 'MANAGER'), async (req, res, next) => {
  try {
    const workerId = String(req.params.id);
    const worker = await prisma.farmWorker.findUnique({
      where: { id: workerId },
      include: { farm: true },
    });
    if (!worker) throw ApiError.notFound('Worker not found');

    const access = await checkFarmAccess(req.user!.id, worker.farmId);
    if (!access || !access.permissions.canManageWorkers) throw ApiError.forbidden('Not your farm');

    const updated = await prisma.farmWorker.update({
      where: { id: workerId },
      include: { farm: true },
      data: {
        ...(req.body.name !== undefined && { name: req.body.name }),
        ...(req.body.phone !== undefined && { phone: req.body.phone }),
        ...(req.body.role !== undefined && { role: req.body.role }),
        ...(req.body.payPerKg !== undefined && { payPerKg: req.body.payPerKg }),
        ...(req.body.dailyRate !== undefined && { dailyRate: req.body.dailyRate }),
        ...(req.body.status !== undefined && { status: req.body.status }),
      },
    });

    res.json({ worker: updated });
  } catch (err) {
    next(err);
  }
});

// Delete worker
router.delete('/:id', requireRole('FARMER', 'ADMIN', 'MANAGER'), async (req, res, next) => {
  try {
    const workerId = String(req.params.id);
    const worker = await prisma.farmWorker.findUnique({
      where: { id: workerId },
      include: { farm: true },
    });
    if (!worker) throw ApiError.notFound('Worker not found');

    const access = await checkFarmAccess(req.user!.id, worker.farmId);
    if (!access || !access.permissions.canManageWorkers) throw ApiError.forbidden('Not your farm');

    await prisma.farmWorker.delete({ where: { id: workerId } });
    res.json({ deleted: true });
  } catch (err) {
    next(err);
  }
});

// Get worker details with stats
router.get('/:id', async (req, res, next) => {
  try {
    const workerId = String(req.params.id);
    const worker = await prisma.farmWorker.findUnique({
      where: { id: workerId },
      include: { farm: true },
    });
    if (!worker) throw ApiError.notFound('Worker not found');

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
    const startOfWeek = new Date(today);
    startOfWeek.setDate(today.getDate() - today.getDay());

    const [todayProd, weekProd, monthProd, totalProd, recentAttendance] = await Promise.all([
      prisma.productionRecord.aggregate({
        where: { workerId, date: today },
        _sum: { weightKg: true, totalPay: true },
        _count: true,
      }),
      prisma.productionRecord.aggregate({
        where: { workerId, date: { gte: startOfWeek } },
        _sum: { weightKg: true, totalPay: true },
        _count: true,
      }),
      prisma.productionRecord.aggregate({
        where: { workerId, date: { gte: startOfMonth } },
        _sum: { weightKg: true, totalPay: true },
        _count: true,
      }),
      prisma.productionRecord.aggregate({
        where: { workerId },
        _sum: { weightKg: true, totalPay: true },
        _count: true,
      }),
      prisma.attendance.findMany({
        where: { workerId },
        orderBy: { date: 'desc' },
        take: 30,
      }),
    ]);

    res.json({
      worker,
      stats: {
        today: {
          kg: todayProd._sum.weightKg?.toNumber() ?? 0,
          pay: todayProd._sum.totalPay?.toNumber() ?? 0,
          days: todayProd._count,
        },
        week: {
          kg: weekProd._sum.weightKg?.toNumber() ?? 0,
          pay: weekProd._sum.totalPay?.toNumber() ?? 0,
          days: weekProd._count,
        },
        month: {
          kg: monthProd._sum.weightKg?.toNumber() ?? 0,
          pay: monthProd._sum.totalPay?.toNumber() ?? 0,
          days: monthProd._count,
        },
        total: {
          kg: totalProd._sum.weightKg?.toNumber() ?? 0,
          pay: totalProd._sum.totalPay?.toNumber() ?? 0,
          days: totalProd._count,
        },
      },
      recentAttendance,
    });
  } catch (err) {
    next(err);
  }
});

export default router;
