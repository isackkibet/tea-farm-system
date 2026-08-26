import { Prisma } from '../../generated/prisma/client.js';
import { prisma } from '../../lib/prisma.js';
import { ApiError } from '../../lib/api-error.js';
import type { CreateFactoryInput, UpdateFactoryInput } from './factories.schemas.js';

export async function create(ownerId: string, input: CreateFactoryInput) {
  const farm = await prisma.farm.findFirst({ where: { id: input.farmId, farmerId: ownerId } });
  if (!farm) throw ApiError.forbidden('Access denied');

  return prisma.factory.create({
    data: {
      farmId: input.farmId,
      name: input.name,
      location: input.location,
      pluckingPricePerKg: input.pluckingPricePerKg,
      factoryPricePerKg: input.factoryPricePerKg,
      notes: input.notes,
    },
  });
}

export async function list(ownerId: string, farmId?: string) {
  const where: Prisma.FactoryWhereInput = {};
  if (farmId) {
    const farm = await prisma.farm.findFirst({ where: { id: farmId, farmerId: ownerId } });
    if (!farm) throw ApiError.forbidden('Access denied');
    where.farmId = farmId;
  } else {
    const farms = await prisma.farm.findMany({ where: { farmerId: ownerId }, select: { id: true } });
    where.farmId = { in: farms.map((f) => f.id) };
  }

  return prisma.factory.findMany({
    where,
    orderBy: { createdAt: 'desc' },
    include: {
      _count: { select: { productions: true } },
      farm: { select: { id: true, name: true } },
    },
  });
}

export async function getOne(id: string, ownerId: string) {
  const factory = await prisma.factory.findUnique({ where: { id } });
  if (!factory) throw ApiError.notFound('Factory not found');

  const farm = await prisma.farm.findFirst({ where: { id: factory.farmId, farmerId: ownerId } });
  if (!farm) throw ApiError.forbidden('Access denied');

  return factory;
}

export async function update(id: string, ownerId: string, input: UpdateFactoryInput) {
  const existing = await getOne(id, ownerId);
  return prisma.factory.update({ where: { id }, data: input });
}

export async function remove(id: string, ownerId: string) {
  await getOne(id, ownerId);
  const hasProductions = await prisma.productionRecord.findFirst({ where: { factoryId: id } });
  if (hasProductions) throw ApiError.conflict('Cannot delete factory with production records');
  await prisma.factory.delete({ where: { id } });
  return { deleted: true };
}
