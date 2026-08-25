import { prisma } from '../../lib/prisma.js';
import { checkFarmAccess } from '../../middleware/farm-access.js';

function toCsv(headers: string[], rows: string[][]): string {
  const escape = (val: string) => {
    if (val.includes(',') || val.includes('"') || val.includes('\n')) {
      return `"${val.replace(/"/g, '""')}"`;
    }
    return val;
  };
  const lines = [headers.map(escape).join(',')];
  for (const row of rows) {
    lines.push(row.map(escape).join(','));
  }
  return lines.join('\n');
}

function getWorkerIds(farmId: string) {
  return prisma.farmWorker.findMany({ where: { farmId }, select: { id: true } }).then((w) => w.map((x) => x.id));
}

function parseDates(query: any) {
  const from = query.from ? new Date(query.from as string) : new Date(new Date().setDate(new Date().getDate() - 30));
  const to = query.to ? new Date(query.to as string) : new Date();
  to.setHours(23, 59, 59, 999);
  return { from, to };
}

export async function productionReport(userId: string, farmId: string, query: any): Promise<string> {
  const access = await checkFarmAccess(userId, farmId);
  if (!access) throw new Error('Access denied');

  const workerIds = await getWorkerIds(farmId);
  const { from, to } = parseDates(query);

  const records = await prisma.productionRecord.findMany({
    where: { workerId: { in: workerIds }, date: { gte: from, lte: to } },
    include: {
      worker: { select: { name: true } },
      field: { select: { name: true } },
    },
    orderBy: { date: 'desc' },
  });

  const headers = ['Date', 'Worker', 'Field', 'Weight (KG)', 'Rate per KG', 'Total Pay', 'Notes'];
  const rows = records.map((r) => [
    r.date.toISOString().slice(0, 10),
    r.worker.name,
    r.field?.name ?? '',
    String(r.weightKg),
    String(r.payPerKg),
    String(r.totalPay),
    r.notes ?? '',
  ]);

  return toCsv(headers, rows);
}

export async function attendanceReport(userId: string, farmId: string, query: any): Promise<string> {
  const access = await checkFarmAccess(userId, farmId);
  if (!access) throw new Error('Access denied');

  const workerIds = await getWorkerIds(farmId);
  const { from, to } = parseDates(query);

  const records = await prisma.attendance.findMany({
    where: { workerId: { in: workerIds }, date: { gte: from, lte: to } },
    include: {
      worker: { select: { name: true } },
      field: { select: { name: true } },
    },
    orderBy: { date: 'desc' },
  });

  const headers = ['Date', 'Worker', 'Field', 'Status', 'Check In', 'Check Out', 'Hours Worked', 'Notes'];
  const rows = records.map((r) => [
    r.date.toISOString().slice(0, 10),
    r.worker.name,
    r.field?.name ?? '',
    r.status,
    r.checkInTime ? new Date(r.checkInTime).toLocaleTimeString() : '',
    r.checkOutTime ? new Date(r.checkOutTime).toLocaleTimeString() : '',
    r.hoursWorked ? String(r.hoursWorked) : '',
    r.notes ?? '',
  ]);

  return toCsv(headers, rows);
}

export async function workerReport(userId: string, farmId: string, query: any): Promise<string> {
  const access = await checkFarmAccess(userId, farmId);
  if (!access) throw new Error('Access denied');

  const workerIds = await getWorkerIds(farmId);
  const { from, to } = parseDates(query);

  const workers = await prisma.farmWorker.findMany({
    where: { farmId },
    select: { id: true, name: true, phone: true, dailyRate: true, status: true },
  });

  const prods = await prisma.productionRecord.findMany({
    where: { workerId: { in: workerIds }, date: { gte: from, lte: to } },
    select: { workerId: true, weightKg: true, totalPay: true, date: true },
  });

  const atts = await prisma.attendance.findMany({
    where: { workerId: { in: workerIds }, date: { gte: from, lte: to } },
    select: { workerId: true, status: true, date: true },
  });

  const headers = ['Worker', 'Phone', 'Daily Rate', 'Status', 'Total KG', 'Total Pay', 'Days Worked', 'Attendance Rate'];
  const rows = workers.map((w) => {
    const wProds = prods.filter((p) => p.workerId === w.id);
    const wAtts = atts.filter((a) => a.workerId === w.id);
    const totalKg = wProds.reduce((s, p) => s + Number(p.weightKg), 0);
    const totalPay = wProds.reduce((s, p) => s + Number(p.totalPay), 0);
    const daysWorked = new Set(wProds.map((p) => p.date.toISOString().slice(0, 10))).size;
    const presentDays = wAtts.filter((a) => a.status === 'PRESENT' || a.status === 'HALF_DAY').length;
    const rate = wAtts.length > 0 ? Math.round((presentDays / wAtts.length) * 100) : 0;

    return [
      w.name,
      w.phone ?? '',
      String(w.dailyRate ?? ''),
      w.status,
      String(Math.round(totalKg * 100) / 100),
      String(Math.round(totalPay)),
      String(daysWorked),
      `${rate}%`,
    ];
  });

  return toCsv(headers, rows);
}

export async function expenseReport(userId: string, farmId: string, query: any): Promise<string> {
  const access = await checkFarmAccess(userId, farmId);
  if (!access) throw new Error('Access denied');

  const { from, to } = parseDates(query);

  const expenses = await prisma.expense.findMany({
    where: { userId: farmId, incurredOn: { gte: from, lte: to } },
    orderBy: { incurredOn: 'desc' },
  });

  const activities = await prisma.farmActivity.findMany({
    where: { farmId, date: { gte: from, lte: to }, cost: { gt: 0 } },
    include: { field: { select: { name: true } } },
    orderBy: { date: 'desc' },
  });

  const headers = ['Date', 'Category', 'Description', 'Amount', 'Source'];
  const rows: string[][] = [];

  for (const e of expenses) {
    rows.push([
      e.incurredOn.toISOString().slice(0, 10),
      e.category,
      e.description ?? '',
      String(e.amount),
      'Expense',
    ]);
  }
  for (const a of activities) {
    rows.push([
      a.date.toISOString().slice(0, 10),
      a.activityType,
      a.description ?? `Activity at ${a.field?.name ?? 'farm'}`,
      String(a.cost),
      'Farm Activity',
    ]);
  }

  rows.sort((a, b) => b[0].localeCompare(a[0]));
  return toCsv(headers, rows);
}

export async function fullReport(userId: string, farmId: string, query: any): Promise<string> {
  const access = await checkFarmAccess(userId, farmId);
  if (!access) throw new Error('Access denied');

  const farm = await prisma.farm.findUnique({ where: { id: farmId } });
  const { from, to } = parseDates(query);
  const workerIds = await getWorkerIds(farmId);

  const [prods, atts, activities, expenses] = await Promise.all([
    prisma.productionRecord.findMany({
      where: { workerId: { in: workerIds }, date: { gte: from, lte: to } },
      include: { worker: { select: { name: true } }, field: { select: { name: true } } },
    }),
    prisma.attendance.findMany({
      where: { workerId: { in: workerIds }, date: { gte: from, lte: to } },
      include: { worker: { select: { name: true } } },
    }),
    prisma.farmActivity.findMany({
      where: { farmId, date: { gte: from, lte: to } },
      include: { field: { select: { name: true } } },
    }),
    prisma.expense.findMany({
      where: { userId: farmId, incurredOn: { gte: from, lte: to } },
    }),
  ]);

  const totalKg = prods.reduce((s, p) => s + Number(p.weightKg), 0);
  const totalPay = prods.reduce((s, p) => s + Number(p.totalPay), 0);
  const activityCosts = activities.reduce((s, a) => s + Number(a.cost ?? 0), 0);
  const expenseTotal = expenses.reduce((s, e) => s + Number(e.amount), 0);
  const presentDays = atts.filter((a) => a.status === 'PRESENT' || a.status === 'HALF_DAY').length;
  const attRate = atts.length > 0 ? Math.round((presentDays / atts.length) * 100) : 0;

  let report = `FARM REPORT: ${farm?.name ?? 'Unknown'}\n`;
  report += `Period: ${from.toISOString().slice(0, 10)} to ${to.toISOString().slice(0, 10)}\n`;
  report += `Generated: ${new Date().toISOString().slice(0, 19)}\n`;
  report += `${'='.repeat(50)}\n\n`;

  report += `SUMMARY\n`;
  report += `-`.repeat(20) + `\n`;
  report += `Total Production: ${Math.round(totalKg)} KG\n`;
  report += `Worker Payments: KSh ${Math.round(totalPay)}\n`;
  report += `Farm Expenses: KSh ${Math.round(activityCosts + expenseTotal)}\n`;
  report += `Attendance Rate: ${attRate}%\n`;
  report += `Workers: ${prods.length > 0 ? new Set(prods.map((p) => p.worker.name)).size : 0}\n\n`;

  report += `PRODUCTION BY WORKER\n`;
  report += `-`.repeat(20) + `\n`;
  const byWorker = new Map<string, number>();
  for (const p of prods) byWorker.set(p.worker.name, (byWorker.get(p.worker.name) ?? 0) + Number(p.weightKg));
  for (const [name, kg] of [...byWorker.entries()].sort((a, b) => b[1] - a[1])) {
    report += `  ${name}: ${Math.round(kg)} KG\n`;
  }

  report += `\nEXPENSES\n`;
  report += `-`.repeat(20) + `\n`;
  for (const e of expenses) {
    report += `  ${e.incurredOn.toISOString().slice(0, 10)} - ${e.category}: KSh ${e.amount}\n`;
  }
  for (const a of activities.filter((a) => Number(a.cost ?? 0) > 0)) {
    report += `  ${a.date.toISOString().slice(0, 10)} - ${a.activityType}: KSh ${a.cost}\n`;
  }

  return report;
}
