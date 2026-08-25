import { prisma } from '../../lib/prisma.js';
import { ApiError } from '../../lib/api-error.js';
import { checkFarmAccess } from '../../middleware/farm-access.js';

function parseRange(from?: string, to?: string) {
  const start = from ? new Date(from) : new Date(new Date().setDate(new Date().getDate() - 30));
  const end = to ? new Date(to) : new Date();
  start.setHours(0, 0, 0, 0);
  end.setHours(23, 59, 59, 999);
  return { start, end };
}

function prevRange(start: Date, end: Date) {
  const ms = end.getTime() - start.getTime();
  return { start: new Date(start.getTime() - ms), end: new Date(start.getTime() - 1) };
}

function pctChange(current: number, prev: number) {
  if (prev === 0) return current > 0 ? 100 : 0;
  return Math.round(((current - prev) / prev) * 1000) / 10;
}

export async function getDashboard(userId: string, farmId: string, from?: string, to?: string) {
  const access = await checkFarmAccess(userId, farmId);
  if (!access) throw ApiError.notFound('Farm not found');

  const { start, end } = parseRange(from, to);
  const prev = prevRange(start, end);

  const farm = await prisma.farm.findUnique({
    where: { id: farmId },
    include: { _count: { select: { workers: true, fields: true } } },
  });

  const [currentStats, prevStats] = await Promise.all([
    aggregateStats(farmId, start, end),
    aggregateStats(farmId, prev.start, prev.end),
  ]);

  return {
    farm: {
      id: farm!.id,
      name: farm!.name,
      location: farm!.location,
      sizeAcres: farm!.sizeAcres,
      teaVariety: farm!.teaVariety,
      totalWorkers: farm!._count.workers,
      totalFields: farm!._count.fields,
    },
    period: { from: start.toISOString(), to: end.toISOString() },
    current: currentStats,
    previous: {
      kg: prevStats.totalKg,
      pay: prevStats.totalPay,
      attendanceRate: prevStats.attendanceRate,
      activeWorkers: prevStats.activeWorkers,
      activeFields: prevStats.activeFields,
      totalExpenses: prevStats.totalExpenses,
      totalActivities: prevStats.totalActivities,
    },
    change: {
      kg: pctChange(currentStats.totalKg, prevStats.totalKg),
      pay: pctChange(currentStats.totalPay, prevStats.totalPay),
      attendanceRate: Math.round((currentStats.attendanceRate - prevStats.attendanceRate) * 10) / 10,
      expenses: pctChange(currentStats.totalExpenses, prevStats.totalExpenses),
    },
    byField: currentStats.byField,
    workers: currentStats.workerBreakdown,
    topWorkers: currentStats.workerBreakdown
      .sort((a: any, b: any) => b.totalKg - a.totalKg)
      .slice(0, 10),
    recentActivities: currentStats.recentActivities,
    expenseBreakdown: currentStats.expenseBreakdown,
    dailyProduction: currentStats.dailyProduction,
  };
}

async function aggregateStats(farmId: string, start: Date, end: Date) {
  const workerIds = (
    await prisma.farmWorker.findMany({ where: { farmId }, select: { id: true } })
  ).map((w) => w.id);

  const [productions, attendance, activities, expenses, farmActivityCosts] = await Promise.all([
    prisma.productionRecord.findMany({
      where: {
        workerId: { in: workerIds },
        date: { gte: start, lte: end },
      },
      select: { weightKg: true, totalPay: true, workerId: true, fieldId: true, date: true },
    }),
    prisma.attendance.findMany({
      where: {
        workerId: { in: workerIds },
        date: { gte: start, lte: end },
      },
      select: { workerId: true, status: true, date: true, fieldId: true },
    }),
    prisma.farmActivity.findMany({
      where: {
        farmId,
        date: { gte: start, lte: end },
      },
      include: {
        field: { select: { id: true, name: true } },
        workers: { include: { worker: { select: { id: true, name: true } } } },
      },
      orderBy: { date: 'desc' },
      take: 50,
    }),
    prisma.expense.findMany({
      where: {
        userId: farmId,
        incurredOn: { gte: start, lte: end },
      },
      select: { category: true, amount: true },
    }),
    prisma.farmActivity.findMany({
      where: { farmId, date: { gte: start, lte: end } },
      select: { cost: true, activityType: true },
    }),
  ]);

  const totalKg = productions.reduce((s, r) => s + Number(r.weightKg), 0);
  const totalPay = productions.reduce((s, r) => s + Number(r.totalPay), 0);

  const totalWorkingDays = Math.max(1, Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)));
  const uniqueWorkerDays = attendance.filter((a) => a.status === 'PRESENT' || a.status === 'HALF_DAY').length;
  const totalWorkerSlots = workerIds.length * totalWorkingDays;
  const attendanceRate = totalWorkerSlots > 0 ? Math.round((uniqueWorkerDays / totalWorkerSlots) * 1000) / 10 : 0;

  const activeWorkerIds = new Set(productions.map((p) => p.workerId));
  const activeFieldIds = new Set(productions.filter((p) => p.fieldId).map((p) => p.fieldId));

  const byField: Record<string, { name: string; kg: number; pay: number; records: number }> = {};
  for (const p of productions) {
    const key = p.fieldId ?? '_unassigned';
    if (!byField[key]) byField[key] = { name: key === '_unassigned' ? 'Unassigned' : '', kg: 0, pay: 0, records: 0 };
    byField[key].kg += Number(p.weightKg);
    byField[key].pay += Number(p.totalPay);
    byField[key].records++;
  }

  const fieldMeta = await prisma.farmField.findMany({ where: { farmId }, select: { id: true, name: true } });
  for (const f of fieldMeta) {
    if (byField[f.id]) byField[f.id].name = f.name;
  }

  const workerBreakdown: any[] = [];
  const workerMap = new Map<string, { kg: number; pay: number; days: Set<string>; presentDays: number; totalDays: number }>();
  for (const p of productions) {
    if (!workerMap.has(p.workerId)) workerMap.set(p.workerId, { kg: 0, pay: 0, days: new Set(), presentDays: 0, totalDays: 0 });
    const w = workerMap.get(p.workerId)!;
    w.kg += Number(p.weightKg);
    w.pay += Number(p.totalPay);
    w.days.add(p.date.toISOString().slice(0, 10));
  }
  for (const a of attendance) {
    if (!workerMap.has(a.workerId)) workerMap.set(a.workerId, { kg: 0, pay: 0, days: new Set(), presentDays: 0, totalDays: 0 });
    const w = workerMap.get(a.workerId)!;
    w.totalDays++;
    if (a.status === 'PRESENT' || a.status === 'HALF_DAY') w.presentDays++;
  }

  const workerNames = await prisma.farmWorker.findMany({
    where: { farmId },
    select: { id: true, name: true, payPerKg: true },
  });
  const nameMap = new Map(workerNames.map((w) => [w.id, { name: w.name, payPerKg: Number(w.payPerKg) }]));

  for (const [id, stats] of workerMap) {
    const meta = nameMap.get(id);
    workerBreakdown.push({
      workerId: id,
      name: meta?.name ?? 'Unknown',
      totalKg: Math.round(stats.kg * 100) / 100,
      totalPay: Math.round(stats.pay * 100) / 100,
      daysWorked: stats.days.size,
      presentDays: stats.presentDays,
      totalDays: stats.totalDays,
      attendanceRate: stats.totalDays > 0 ? Math.round((stats.presentDays / stats.totalDays) * 100) : 0,
      avgKgPerDay: stats.days.size > 0 ? Math.round((stats.kg / stats.days.size) * 100) / 100 : 0,
      payPerKg: meta?.payPerKg ?? 0,
    });
  }

  const byType: Record<string, { count: number; cost: number }> = {};
  for (const a of farmActivityCosts) {
    if (!byType[a.activityType]) byType[a.activityType] = { count: 0, cost: 0 };
    byType[a.activityType].count++;
    byType[a.activityType].cost += Number(a.cost ?? 0);
  }

  const expenseBreakdown: Record<string, number> = {};
  let totalExpenses = 0;
  for (const e of expenses) {
    expenseBreakdown[e.category] = (expenseBreakdown[e.category] ?? 0) + Number(e.amount);
    totalExpenses += Number(e.amount);
  }
  for (const [type, data] of Object.entries(byType)) {
    if (data.cost > 0) {
      const label = `farm_${type.toLowerCase()}`;
      expenseBreakdown[label] = (expenseBreakdown[label] ?? 0) + data.cost;
      totalExpenses += data.cost;
    }
  }

  const dailyProductionMap: Record<string, { kg: number; pay: number; workers: Set<string> }> = {};
  for (const p of productions) {
    const day = p.date.toISOString().slice(0, 10);
    if (!dailyProductionMap[day]) dailyProductionMap[day] = { kg: 0, pay: 0, workers: new Set() };
    dailyProductionMap[day].kg += Number(p.weightKg);
    dailyProductionMap[day].pay += Number(p.totalPay);
    dailyProductionMap[day].workers.add(p.workerId);
  }

  const dailyProduction = Object.entries(dailyProductionMap)
    .map(([date, d]) => ({
      date,
      kg: Math.round(d.kg * 100) / 100,
      pay: Math.round(d.pay * 100) / 100,
      workers: d.workers.size,
    }))
    .sort((a, b) => a.date.localeCompare(b.date));

  return {
    totalKg: Math.round(totalKg * 100) / 100,
    totalPay: Math.round(totalPay * 100) / 100,
    totalRecords: productions.length,
    attendanceRate,
    activeWorkers: activeWorkerIds.size,
    activeFields: activeFieldIds.size,
    totalExpenses: Math.round(totalExpenses * 100) / 100,
    totalActivities: activities.length,
    byField: Object.entries(byField).map(([id, data]) => ({ fieldId: id === '_unassigned' ? null : id, ...data })),
    workerBreakdown,
    recentActivities: activities.slice(0, 10),
    expenseBreakdown: Object.entries(expenseBreakdown).map(([category, amount]) => ({ category, amount: Math.round(amount * 100) / 100 })),
    dailyProduction,
  };
}

export async function getFieldComparison(userId: string, farmId: string, from?: string, to?: string) {
  const access = await checkFarmAccess(userId, farmId);
  if (!access) throw ApiError.notFound('Farm not found');

  const { start, end } = parseRange(from, to);
  const prev = prevRange(start, end);

  const fields = await prisma.farmField.findMany({
    where: { farmId },
    select: { id: true, name: true, areaAcres: true, teaVariety: true },
  });

  const workerIds = (
    await prisma.farmWorker.findMany({ where: { farmId }, select: { id: true } })
  ).map((w) => w.id);

  const [currentProds, prevProds] = await Promise.all([
    prisma.productionRecord.findMany({
      where: { workerId: { in: workerIds }, fieldId: { in: fields.map((f) => f.id) }, date: { gte: start, lte: end } },
      select: { fieldId: true, weightKg: true, totalPay: true, date: true },
    }),
    prisma.productionRecord.findMany({
      where: { workerId: { in: workerIds }, fieldId: { in: fields.map((f) => f.id) }, date: { gte: prev.start, lte: prev.end } },
      select: { fieldId: true, weightKg: true, totalPay: true },
    }),
  ]);

  const currentByField: Record<string, { kg: number; pay: number; days: Set<string> }> = {};
  for (const p of currentProds) {
    if (!p.fieldId) continue;
    if (!currentByField[p.fieldId]) currentByField[p.fieldId] = { kg: 0, pay: 0, days: new Set() };
    currentByField[p.fieldId].kg += Number(p.weightKg);
    currentByField[p.fieldId].pay += Number(p.totalPay);
    currentByField[p.fieldId].days.add(p.date.toISOString().slice(0, 10));
  }

  const prevByField: Record<string, { kg: number; pay: number }> = {};
  for (const p of prevProds) {
    if (!p.fieldId) continue;
    if (!prevByField[p.fieldId]) prevByField[p.fieldId] = { kg: 0, pay: 0 };
    prevByField[p.fieldId].kg += Number(p.weightKg);
    prevByField[p.fieldId].pay += Number(p.totalPay);
  }

  const fieldAnalytics = fields.map((f) => {
    const curr = currentByField[f.id] ?? { kg: 0, pay: 0, days: new Set() };
    const prev = prevByField[f.id] ?? { kg: 0, pay: 0 };
    return {
      fieldId: f.id,
      name: f.name,
      areaAcres: f.areaAcres,
      teaVariety: f.teaVariety,
      currentKg: Math.round(curr.kg * 100) / 100,
      currentPay: Math.round(curr.pay * 100) / 100,
      previousKg: Math.round(prev.kg * 100) / 100,
      previousPay: Math.round(prev.pay * 100) / 100,
      kgChange: pctChange(curr.kg, prev.kg),
      payChange: pctChange(curr.pay, prev.pay),
      daysActive: curr.days.size,
      avgKgPerDay: curr.days.size > 0 ? Math.round((curr.kg / curr.days.size) * 100) / 100 : 0,
      kgPerAcre: Number(f.areaAcres) > 0 ? Math.round((curr.kg / Number(f.areaAcres)) * 100) / 100 : 0,
    };
  });

  return { fields: fieldAnalytics };
}

export async function getWorkerRankings(userId: string, farmId: string, from?: string, to?: string) {
  const access = await checkFarmAccess(userId, farmId);
  if (!access) throw ApiError.notFound('Farm not found');

  const { start, end } = parseRange(from, to);

  const workers = await prisma.farmWorker.findMany({
    where: { farmId },
    select: { id: true, name: true, role: true, payPerKg: true, dailyRate: true, status: true },
  });

  const workerIds = workers.map((w) => w.id);

  const [productions, attendance] = await Promise.all([
    prisma.productionRecord.findMany({
      where: { workerId: { in: workerIds }, date: { gte: start, lte: end } },
      select: { workerId: true, weightKg: true, totalPay: true, date: true },
    }),
    prisma.attendance.findMany({
      where: { workerId: { in: workerIds }, date: { gte: start, lte: end } },
      select: { workerId: true, status: true },
    }),
  ]);

  const totalDays = Math.max(1, Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)));

  const rankings = workers.map((w) => {
    const wProds = productions.filter((p) => p.workerId === w.id);
    const wAttend = attendance.filter((a) => a.workerId === w.id);
    const totalKg = wProds.reduce((s, p) => s + Number(p.weightKg), 0);
    const totalPay = wProds.reduce((s, p) => s + Number(p.totalPay), 0);
    const daysWorked = new Set(wProds.map((p) => p.date.toISOString().slice(0, 10))).size;
    const presentDays = wAttend.filter((a) => a.status === 'PRESENT' || a.status === 'HALF_DAY').length;

    return {
      workerId: w.id,
      name: w.name,
      role: w.role,
      status: w.status,
      payPerKg: Number(w.payPerKg),
      totalKg: Math.round(totalKg * 100) / 100,
      totalPay: Math.round(totalPay * 100) / 100,
      daysWorked,
      presentDays,
      attendanceRate: totalDays > 0 ? Math.round((presentDays / totalDays) * 100) : 0,
      avgKgPerDay: daysWorked > 0 ? Math.round((totalKg / daysWorked) * 100) / 100 : 0,
    };
  });

  rankings.sort((a, b) => b.totalKg - a.totalKg);

  return {
    rankings,
    summary: {
      totalWorkers: workers.length,
      activeWorkers: workers.filter((w) => w.status === 'ACTIVE').length,
      totalKg: Math.round(rankings.reduce((s, r) => s + r.totalKg, 0) * 100) / 100,
      totalPay: Math.round(rankings.reduce((s, r) => s + r.totalPay, 0) * 100) / 100,
      avgKgPerWorker: workers.length > 0 ? Math.round((rankings.reduce((s, r) => s + r.totalKg, 0) / workers.length) * 100) / 100 : 0,
    },
  };
}
