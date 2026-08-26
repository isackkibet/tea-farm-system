import { Prisma } from '../../generated/prisma/client.js';
import { prisma } from '../../lib/prisma.js';
import { ApiError } from '../../lib/api-error.js';
import type { CreatePaymentInput, ListPaymentsQuery } from './worker-payments.schemas.js';

export async function create(recordedBy: string, input: CreatePaymentInput) {
  const worker = await prisma.farmWorker.findUnique({ where: { id: input.workerId } });
  if (!worker) throw ApiError.notFound('Worker not found');

  return prisma.workerPayment.create({
    data: {
      workerId: input.workerId,
      farmId: input.farmId,
      amount: input.amount,
      bonus: input.bonus,
      period: input.period,
      description: input.description,
      recordedBy,
    },
    include: {
      worker: { select: { id: true, name: true, phone: true } },
    },
  });
}

export async function list(ownerId: string, query: ListPaymentsQuery) {
  const where: Prisma.WorkerPaymentWhereInput = {};

  if (query.farmId) {
    const farm = await prisma.farm.findFirst({ where: { id: query.farmId, farmerId: ownerId } });
    if (!farm) throw ApiError.forbidden('Access denied');
    where.farmId = query.farmId;
  } else {
    const farms = await prisma.farm.findMany({ where: { farmerId: ownerId }, select: { id: true } });
    where.farmId = { in: farms.map((f) => f.id) };
  }

  if (query.workerId) where.workerId = query.workerId;
  if (query.from || query.to) {
    where.paidAt = {
      ...(query.from && { gte: query.from }),
      ...(query.to && { lte: query.to }),
    };
  }

  const [items, totals] = await Promise.all([
    prisma.workerPayment.findMany({
      where,
      orderBy: { paidAt: 'desc' },
      include: {
        worker: { select: { id: true, name: true, phone: true } },
        farm: { select: { id: true, name: true } },
      },
    }),
    prisma.workerPayment.aggregate({
      where,
      _sum: { amount: true, bonus: true },
      _count: true,
    }),
  ]);

  return {
    items,
    totals: {
      totalAmount: totals._sum.amount?.toNumber() ?? 0,
      totalBonus: totals._sum.bonus?.toNumber() ?? 0,
      count: totals._count,
    },
  };
}

export async function remove(id: string, ownerId: string) {
  const payment = await prisma.workerPayment.findUnique({ where: { id } });
  if (!payment) throw ApiError.notFound('Payment not found');
  const farm = await prisma.farm.findFirst({ where: { id: payment.farmId, farmerId: ownerId } });
  if (!farm) throw ApiError.forbidden('Access denied');
  await prisma.workerPayment.delete({ where: { id } });
  return { deleted: true };
}

export async function getWorkerSummary(ownerId: string, farmId: string) {
  const farm = await prisma.farm.findFirst({ where: { id: farmId, farmerId: ownerId } });
  if (!farm) throw ApiError.forbidden('Access denied');

  const workers = await prisma.farmWorker.findMany({
    where: { farmId, status: 'ACTIVE' },
    include: {
      productions: {
        select: { weightKg: true, totalPay: true, totalBonus: true, date: true },
        orderBy: { date: 'desc' },
      },
      workerPayments: {
        select: { amount: true, bonus: true, paidAt: true },
        where: { farmId },
      },
    },
  });

  return workers.map((w) => {
    const totalPlucked = w.productions.reduce((sum, p) => sum + Number(p.weightKg), 0);
    const totalEarned = w.productions.reduce((sum, p) => sum + Number(p.totalPay), 0);
    const totalBonusEarned = w.productions.reduce((sum, p) => sum + Number(p.totalBonus ?? 0), 0);
    const totalPaid = w.workerPayments.reduce((sum, p) => sum + Number(p.amount), 0);
    const totalBonusPaid = w.workerPayments.reduce((sum, p) => sum + Number(p.bonus), 0);

    return {
      id: w.id,
      name: w.name,
      phone: w.phone,
      totalPlucked,
      totalEarned,
      totalBonusEarned,
      totalPaid,
      totalBonusPaid,
      balance: totalEarned - totalPaid,
      bonusBalance: totalBonusEarned - totalBonusPaid,
      daysWorked: w.productions.length,
      lastWorked: w.productions[0]?.date ?? null,
    };
  });
}
