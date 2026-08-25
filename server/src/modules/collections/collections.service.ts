import { PaymentStatus, Prisma } from '../../generated/prisma/client.js';
import { prisma } from '../../lib/prisma.js';
import { ApiError } from '../../lib/api-error.js';
import type {
  CreateCollectionInput,
  ListCollectionsQuery,
  UpdateCollectionInput,
} from './collections.schemas.js';

type AuthUser = { id: string; role: string };

function computeGross(weightKg: number, pricePerKg: number) {
  return new Prisma.Decimal(weightKg).times(new Prisma.Decimal(pricePerKg));
}

const collectionInclude = {
  farmer: { select: { id: true, name: true, phone: true, farmerProfile: { select: { farmName: true } } } },
  buyer: { select: { id: true, name: true } },
} as const;

async function assertActiveFarmer(farmerId: string) {
  const farmer = await prisma.user.findFirst({
    where: { id: farmerId, role: 'FARMER', status: 'ACTIVE' },
  });
  if (!farmer) throw ApiError.badRequest('Selected farmer does not exist or is not active');
  return farmer;
}

export async function create(buyerId: string, input: CreateCollectionInput) {
  await assertActiveFarmer(input.farmerId);

  const collection = await prisma.teaCollection.create({
    data: {
      buyerId,
      farmerId: input.farmerId,
      weightKg: input.weightKg,
      pricePerKg: input.pricePerKg,
      grossAmount: computeGross(input.weightKg, input.pricePerKg),
      collectionDate: input.collectionDate ?? new Date(),
      notes: input.notes,
    },
    include: collectionInclude,
  });

  await prisma.notification.create({
    data: {
      userId: input.farmerId,
      title: 'New tea collection recorded',
      body: `${input.weightKg} KG at KSh ${input.pricePerKg}/KG = KSh ${collection.grossAmount}. Payment via Paystack M-PESA.`,
      type: 'COLLECTION',
      metadata: { collectionId: collection.id, paymentMode: input.paymentMode },
    },
  });

  return collection;
}

function scopeWhere(user: AuthUser): Prisma.TeaCollectionWhereInput {
  if (user.role === 'ADMIN') return {};
  if (user.role === 'BUYER') return { buyerId: user.id };
  return { farmerId: user.id };
}

export async function list(user: AuthUser, query: ListCollectionsQuery) {
  const where: Prisma.TeaCollectionWhereInput = {
    ...scopeWhere(user),
    ...(query.farmerId && { farmerId: query.farmerId }),
    ...(query.from || query.to
      ? {
          collectionDate: {
            ...(query.from && { gte: query.from }),
            ...(query.to && { lte: query.to }),
          },
        }
      : {}),
  };

  const [items, total] = await Promise.all([
    prisma.teaCollection.findMany({
      where,
      include: collectionInclude,
      orderBy: { collectionDate: 'desc' },
      skip: (query.page - 1) * query.limit,
      take: query.limit,
    }),
    prisma.teaCollection.count({ where }),
  ]);

  const totals = await prisma.teaCollection.aggregate({
    where,
    _sum: { weightKg: true, grossAmount: true },
  });

  return {
    items,
    totals: {
      weightKg: totals._sum.weightKg?.toNumber() ?? 0,
      grossAmount: totals._sum.grossAmount?.toNumber() ?? 0,
    },
    pagination: { page: query.page, limit: query.limit, total, pages: Math.ceil(total / query.limit) },
  };
}

export async function getOne(id: string, user: AuthUser) {
  const collection = await prisma.teaCollection.findUnique({
    where: { id },
    include: {
      ...collectionInclude,
      payments: { orderBy: { initiatedAt: 'desc' }, take: 5 },
    },
  });
  if (!collection) throw ApiError.notFound('Collection not found');
  if (user.role !== 'ADMIN' && collection.buyerId !== user.id && collection.farmerId !== user.id) {
    throw ApiError.forbidden('You do not have access to this collection');
  }
  return collection;
}

async function getOwnedOrThrow(id: string, user: AuthUser) {
  const collection = await prisma.teaCollection.findUnique({ where: { id } });
  if (!collection) throw ApiError.notFound('Collection not found');
  if (user.role !== 'ADMIN' && collection.buyerId !== user.id) {
    throw ApiError.forbidden('Only the recording buyer can modify a collection');
  }
  if (collection.collectionStatus === 'CANCELLED') {
    throw ApiError.conflict('This collection is cancelled');
  }
  const activePayment = await prisma.payment.findFirst({
    where: {
      teaCollectionId: id,
      status: { in: [PaymentStatus.PROCESSING, PaymentStatus.SUCCESS] },
    },
  });
  if (activePayment) {
    throw ApiError.conflict('Cannot modify a collection with an active or completed payment');
  }
  return collection;
}

export async function update(id: string, user: AuthUser, input: UpdateCollectionInput) {
  await getOwnedOrThrow(id, user);

  const data: Prisma.TeaCollectionUpdateInput = {};
  if (input.notes !== undefined) data.notes = input.notes;

  if (input.weightKg !== undefined || input.pricePerKg !== undefined) {
    const current = await prisma.teaCollection.findUniqueOrThrow({ where: { id } });
    const weight = input.weightKg ?? Number(current.weightKg);
    const price = input.pricePerKg ?? Number(current.pricePerKg);
    data.weightKg = input.weightKg;
    data.pricePerKg = input.pricePerKg;
    data.grossAmount = computeGross(weight, price);
  }

  return prisma.teaCollection.update({ where: { id }, data, include: collectionInclude });
}

export async function cancel(id: string, user: AuthUser) {
  await getOwnedOrThrow(id, user);
  return prisma.teaCollection.update({
    where: { id },
    data: { collectionStatus: 'CANCELLED' },
    include: collectionInclude,
  });
}
