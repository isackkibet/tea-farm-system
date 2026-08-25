import { PaymentStatus, Prisma } from '../../generated/prisma/client.js';
import { prisma } from '../../lib/prisma.js';

type AuthUser = { id: string; role: string };

function scopeWhere(user: AuthUser): Prisma.TeaCollectionWhereInput {
  if (user.role === 'ADMIN') return {};
  if (user.role === 'BUYER') return { buyerId: user.id };
  return { farmerId: user.id };
}

function startOfDay(d: Date) {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}

function endOfDay(d: Date) {
  const x = new Date(d);
  x.setHours(23, 59, 59, 999);
  return x;
}

export async function rangeSummary(user: AuthUser, from?: Date, to?: Date) {
  const dateFilter = from
    ? { collectionDate: { gte: startOfDay(from), ...(to && { lte: endOfDay(to) }) } }
    : {};

  const where: Prisma.TeaCollectionWhereInput = {
    ...scopeWhere(user),
    collectionStatus: { not: 'CANCELLED' },
    ...dateFilter,
  };

  const [totals, distinctFarmers, pendingResult] = await Promise.all([
    prisma.teaCollection.aggregate({
      where,
      _sum: { weightKg: true, grossAmount: true },
      _count: true,
    }),
    prisma.teaCollection.findMany({
      where,
      distinct: ['farmerId'],
      select: { farmerId: true },
    }),
    prisma.teaCollection.aggregate({
      where: {
        ...scopeWhere(user),
        collectionStatus: { not: 'CANCELLED' },
        paymentStatus: PaymentStatus.PENDING,
        ...dateFilter,
      },
      _sum: { grossAmount: true },
    }),
  ]);

  return {
    from: from ?? null,
    to: to ?? null,
    kg: totals._sum.weightKg?.toNumber() ?? 0,
    amountKes: totals._sum.grossAmount?.toNumber() ?? 0,
    collections: totals._count,
    farmers: distinctFarmers.length,
    pendingKes: pendingResult._sum.grossAmount?.toNumber() ?? 0,
  };
}

export async function pendingPaymentsTotal(user: AuthUser) {
  const result = await prisma.teaCollection.aggregate({
    where: {
      ...scopeWhere(user),
      collectionStatus: { not: 'CANCELLED' },
      paymentStatus: PaymentStatus.PENDING,
    },
    _sum: { grossAmount: true },
  });
  return result._sum.grossAmount?.toNumber() ?? 0;
}
