import { Router } from 'express';
import { authenticate, requireRole } from '../../middleware/auth.js';
import { prisma } from '../../lib/prisma.js';
import { ApiError } from '../../lib/api-error.js';
import { checkFarmAccess } from '../../middleware/farm-access.js';
import { publishFarmUpdate } from '../../lib/event-bus.js';

const router = Router();

router.use(authenticate);

// Record daily production
router.post('/', requireRole('FARMER', 'ADMIN', 'MANAGER'), async (req, res, next) => {
  try {
    const { workerId, date, weightKg, payPerKg, notes, fieldId, factoryId, lorryId, destination } = req.body;
    if (!workerId || weightKg === undefined) {
      throw ApiError.badRequest('workerId and weightKg are required');
    }

    const worker = await prisma.farmWorker.findUnique({
      where: { id: workerId },
      include: { farm: true },
    });
    if (!worker) throw ApiError.notFound('Worker not found');

    const access = await checkFarmAccess(req.user!.id, worker.farmId);
    if (!access || !access.permissions.canManageProduction) throw ApiError.forbidden('Not your farm');

    if (fieldId) {
      const field = await prisma.farmField.findFirst({ where: { id: fieldId, farmId: worker.farmId } });
      if (!field) throw ApiError.notFound('Field not found on this farm');
    }

    if (factoryId) {
      const factory = await prisma.factory.findFirst({ where: { id: factoryId, farmId: worker.farmId } });
      if (!factory) throw ApiError.notFound('Factory not found on this farm');
    }

    if (lorryId) {
      const lorry = await prisma.transportVehicle.findFirst({ where: { id: lorryId } });
      if (!lorry) throw ApiError.notFound('Vehicle not found');
    }

    const recordDate = date ? new Date(date) : new Date();
    recordDate.setHours(0, 0, 0, 0);

    const rate = payPerKg ?? Number(worker.payPerKg);
    const totalPay = Math.round(weightKg * rate * 100) / 100;

    let factoryPricePerKg: number | null = null;
    let bonusPerKg: number | null = null;
    let totalBonus: number | null = null;

    if (factoryId) {
      const factory = await prisma.factory.findUnique({ where: { id: factoryId } });
      if (factory) {
        factoryPricePerKg = Number(factory.factoryPricePerKg);
        bonusPerKg = Math.round((factoryPricePerKg - rate) * 100) / 100;
        totalBonus = Math.round(bonusPerKg * weightKg * 100) / 100;
      }
    }

    const record = await prisma.productionRecord.create({
      data: {
        workerId,
        fieldId: fieldId ?? null,
        factoryId: factoryId ?? null,
        lorryId: lorryId ?? null,
        date: recordDate,
        weightKg,
        payPerKg: rate,
        factoryPricePerKg,
        bonusPerKg,
        totalPay,
        totalBonus,
        notes,
        destination,
        recordedBy: req.user!.id,
      },
      include: {
        worker: { select: { id: true, name: true, role: true } },
        factory: { select: { id: true, name: true } },
        lorry: { select: { id: true, registration: true } },
        field: { select: { id: true, name: true } },
      },
    });

    void publishFarmUpdate(worker.farmId, 'production', {
      workerId,
      workerName: worker.name,
      weightKg: record.weightKg,
    });

    res.json({ record });
  } catch (err) {
    next(err);
  }
});

// Bulk record production
router.post('/bulk', requireRole('FARMER', 'ADMIN', 'MANAGER'), async (req, res, next) => {
  try {
    const { records, date, factoryId, lorryId, destination } = req.body;
    if (!records?.length) throw ApiError.badRequest('records array is required');

    const recordDate = date ? new Date(date) : new Date();
    recordDate.setHours(0, 0, 0, 0);

    let factoryData: { factoryPricePerKg: number; bonusPerKg: number } | null = null;
    if (factoryId) {
      const factory = await prisma.factory.findUnique({ where: { id: factoryId } });
      if (factory) {
        factoryData = {
          factoryPricePerKg: Number(factory.factoryPricePerKg),
          bonusPerKg: 0,
        };
      }
    }

    const results = await Promise.all(
      records.map(async (r: { workerId: string; weightKg: number; payPerKg?: number; notes?: string; fieldId?: string }) => {
        const worker = await prisma.farmWorker.findUnique({ where: { id: r.workerId } });
        if (!worker) throw ApiError.notFound(`Worker ${r.workerId} not found`);

        const rate = r.payPerKg ?? Number(worker.payPerKg);
        const totalPay = Math.round(r.weightKg * rate * 100) / 100;

        let bonusPerKg: number | null = null;
        let totalBonus: number | null = null;
        let factoryPricePerKg: number | null = null;

        if (factoryData) {
          factoryPricePerKg = factoryData.factoryPricePerKg;
          bonusPerKg = Math.round((factoryPricePerKg - rate) * 100) / 100;
          totalBonus = Math.round(bonusPerKg * r.weightKg * 100) / 100;
        }

        return prisma.productionRecord.create({
          data: {
            workerId: r.workerId,
            fieldId: r.fieldId ?? null,
            factoryId: factoryId ?? null,
            lorryId: lorryId ?? null,
            date: recordDate,
            weightKg: r.weightKg,
            payPerKg: rate,
            factoryPricePerKg,
            bonusPerKg,
            totalPay,
            totalBonus,
            notes: r.notes,
            destination,
            recordedBy: req.user!.id,
          },
        });
      })
    );

    res.json({ records: results, count: results.length });
  } catch (err) {
    next(err);
  }
});

// List production records
router.get('/', async (req, res, next) => {
  try {
    const farmId = req.query.farmId as string | undefined;
    const workerId = req.query.workerId as string | undefined;
    const fieldId = req.query.fieldId as string | undefined;
    const date = req.query.date as string | undefined;
    const from = req.query.from as string | undefined;
    const to = req.query.to as string | undefined;
    if (!farmId && !workerId) throw ApiError.badRequest('farmId or workerId required');

    const dateFilter: Record<string, unknown> = {};
    if (date) {
      const d = new Date(date);
      d.setHours(0, 0, 0, 0);
      dateFilter.date = d;
    } else {
      if (from) dateFilter.gte = new Date(from);
      if (to) dateFilter.lte = new Date(to);
    }

    const records = await prisma.productionRecord.findMany({
      where: {
        ...(workerId ? { workerId } : {}),
        ...(farmId ? { worker: { farmId } } : {}),
        ...(fieldId ? { fieldId } : {}),
        ...(Object.keys(dateFilter).length > 0 ? { date: dateFilter as any } : {}),
      },
      include: {
        worker: { select: { id: true, name: true, role: true } },
        field: { select: { id: true, name: true } },
        factory: { select: { id: true, name: true } },
        lorry: { select: { id: true, registration: true } },
      },
      orderBy: [{ date: 'desc' }, { worker: { name: 'asc' } }],
      take: 200,
    });

    const totalKg = records.reduce((sum: number, r: typeof records[number]) => sum + Number(r.weightKg), 0);
    const totalPay = records.reduce((sum: number, r: typeof records[number]) => sum + Number(r.totalPay), 0);

    res.json({ records, totals: { kg: totalKg, pay: totalPay, count: records.length } });
  } catch (err) {
    next(err);
  }
});

// Get farm production summary
router.get('/summary', async (req, res, next) => {
  try {
    const farmId = req.query.farmId as string | undefined;
    const from = req.query.from as string | undefined;
    const to = req.query.to as string | undefined;
    if (!farmId) throw ApiError.badRequest('farmId required');

    const dateFilter: Record<string, unknown> = {};
    if (from) dateFilter.gte = new Date(from);
    if (to) dateFilter.lte = new Date(to);

    const records = await prisma.productionRecord.findMany({
      where: {
        worker: { farmId },
        ...(Object.keys(dateFilter).length > 0 ? { date: dateFilter as any } : {}),
      },
      include: {
        worker: { select: { id: true, name: true } },
        field: { select: { id: true, name: true } },
        factory: { select: { id: true, name: true } },
      },
    });

    const totalKg = records.reduce((sum: number, r: typeof records[number]) => sum + Number(r.weightKg), 0);
    const totalPay = records.reduce((sum: number, r: typeof records[number]) => sum + Number(r.totalPay), 0);
    const uniqueDays = new Set(records.map((r: typeof records[number]) => r.date.toISOString().slice(0, 10))).size;
    const uniqueWorkers = new Set(records.map((r: typeof records[number]) => r.workerId)).size;

    const byWorker = records.reduce((acc: Record<string, { name: string; kg: number; pay: number; days: Set<string> }>, r: typeof records[number]) => {
      if (!acc[r.workerId]) {
        acc[r.workerId] = { name: r.worker.name, kg: 0, pay: 0, days: new Set() };
      }
      acc[r.workerId].kg += Number(r.weightKg);
      acc[r.workerId].pay += Number(r.totalPay);
      acc[r.workerId].days.add(r.date.toISOString().slice(0, 10));
      return acc;
    }, {} as Record<string, { name: string; kg: number; pay: number; days: Set<string> }>);

    const workerBreakdown = Object.entries(byWorker).map(([id, w]) => ({
      workerId: id,
      name: w.name,
      kg: Math.round(w.kg * 100) / 100,
      pay: Math.round(w.pay * 100) / 100,
      days: w.days.size,
      avgKgPerDay: w.days.size > 0 ? Math.round((w.kg / w.days.size) * 100) / 100 : 0,
    }));

    res.json({
      totalKg: Math.round(totalKg * 100) / 100,
      totalPay: Math.round(totalPay * 100) / 100,
      totalDays: uniqueDays,
      totalWorkers: uniqueWorkers,
      avgKgPerDay: uniqueDays > 0 ? Math.round((totalKg / uniqueDays) * 100) / 100 : 0,
      avgPayPerDay: uniqueDays > 0 ? Math.round((totalPay / uniqueDays) * 100) / 100 : 0,
      workerBreakdown,
    });
  } catch (err) {
    next(err);
  }
});

// Payment approvals
router.get('/approvals', async (req, res, next) => {
  try {
    const farmId = req.query.farmId as string | undefined;
    const status = req.query.status as string | undefined;
    if (!farmId) throw ApiError.badRequest('farmId required');

    const approvals = await prisma.paymentApproval.findMany({
      where: {
        worker: { farmId },
        ...(status ? { status: status as any } : {}),
      },
      include: { worker: { select: { id: true, name: true, phone: true } } },
      orderBy: { createdAt: 'desc' },
    });

    res.json({ approvals });
  } catch (err) {
    next(err);
  }
});

// Create payment approval
router.post('/approvals', requireRole('FARMER', 'ADMIN', 'MANAGER'), async (req, res, next) => {
  try {
    const { workerId, amount, period, notes } = req.body;
    if (!workerId || !amount) throw ApiError.badRequest('workerId and amount required');

    const worker = await prisma.farmWorker.findUnique({
      where: { id: workerId },
      include: { farm: true },
    });
    if (!worker) throw ApiError.notFound('Worker not found');

    const access = await checkFarmAccess(req.user!.id, worker.farmId);
    if (!access || !access.permissions.canManageProduction) throw ApiError.forbidden('Not your farm');

    const approval = await prisma.paymentApproval.create({
      data: { workerId, amount, period, notes },
    });

    res.json({ approval });
  } catch (err) {
    next(err);
  }
});

// Approve/reject payment
router.patch('/approvals/:id', requireRole('FARMER', 'ADMIN'), async (req, res, next) => {
  try {
    const { status } = req.body;
    if (!['APPROVED', 'REJECTED', 'PAID'].includes(status)) {
      throw ApiError.badRequest('Invalid status');
    }

    const approvalId = String(req.params.id);
    const approval = await prisma.paymentApproval.update({
      where: { id: approvalId },
      data: {
        status,
        approvedBy: req.user!.id,
        approvedAt: status === 'APPROVED' ? new Date() : undefined,
        paidAt: status === 'PAID' ? new Date() : undefined,
      },
    });

    res.json({ approval });
  } catch (err) {
    next(err);
  }
});

// Farm dashboard: recent production, activities, stats
router.get('/dashboard', async (req, res, next) => {
  try {
    const farmId = req.query.farmId as string;
    if (!farmId) throw ApiError.badRequest('farmId required');

    const now = new Date();
    const today = new Date(now); today.setHours(0, 0, 0, 0);
    const weekAgo = new Date(today); weekAgo.setDate(weekAgo.getDate() - 7);
    const monthAgo = new Date(today); monthAgo.setDate(monthAgo.getDate() - 30);

    const [todayRecords, weekRecords, recentActivities, pendingApprovals, factoryStats] = await Promise.all([
      prisma.productionRecord.findMany({
        where: { worker: { farmId }, date: { gte: today } },
        include: { worker: { select: { name: true } }, factory: { select: { name: true } } },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.productionRecord.findMany({
        where: { worker: { farmId }, date: { gte: weekAgo } },
        include: { worker: { select: { name: true } }, factory: { select: { name: true } } },
      }),
      prisma.farmActivity.findMany({
        where: { farmId },
        include: { field: { select: { name: true } } },
        orderBy: { createdAt: 'desc' },
        take: 5,
      }),
      prisma.paymentApproval.findMany({
        where: { worker: { farmId }, status: 'PENDING' },
        include: { worker: { select: { name: true, phone: true } } },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.productionRecord.groupBy({
        by: ['factoryId'],
        where: { worker: { farmId }, date: { gte: monthAgo } },
        _sum: { weightKg: true, totalPay: true, totalBonus: true },
        _count: true,
      }),
    ]);

    const todayKg = todayRecords.reduce((s, r) => s + Number(r.weightKg), 0);
    const todayPay = todayRecords.reduce((s, r) => s + Number(r.totalPay), 0);
    const todayBonus = todayRecords.reduce((s, r) => s + Number(r.totalBonus ?? 0), 0);
    const weekKg = weekRecords.reduce((s, r) => s + Number(r.weightKg), 0);
    const weekPay = weekRecords.reduce((s, r) => s + Number(r.totalPay), 0);

    const factoryNames = await prisma.factory.findMany({
      where: { farmId },
      select: { id: true, name: true },
    });
    const factoryNameMap = Object.fromEntries(factoryNames.map((f) => [f.id, f.name]));

    res.json({
      today: { kg: todayKg, pay: todayPay, bonus: todayBonus, records: todayRecords.length },
      thisWeek: { kg: weekKg, pay: weekPay },
      recentActivities,
      pendingApprovals,
      byFactory: factoryStats.map((fs) => ({
        factoryId: fs.factoryId,
        factoryName: fs.factoryId ? factoryNameMap[fs.factoryId] ?? 'Unknown' : 'Unassigned',
        totalKg: Number(fs._sum.weightKg ?? 0),
        totalPay: Number(fs._sum.totalPay ?? 0),
        totalBonus: Number(fs._sum.totalBonus ?? 0),
        count: fs._count,
      })),
    });
  } catch (err) {
    next(err);
  }
});

export default router;
