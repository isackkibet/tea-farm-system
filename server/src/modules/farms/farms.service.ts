import { prisma } from '../../lib/prisma.js';
import { ApiError } from '../../lib/api-error.js';
import type { CreateFarmInput, UpdateFarmInput } from './farms.schemas.js';

export async function listMyFarms(farmerId: string) {
  return prisma.farm.findMany({
    where: { farmerId },
    orderBy: { createdAt: 'desc' },
  });
}

export async function createFarm(farmerId: string, input: CreateFarmInput) {
  return prisma.farm.create({ data: { farmerId, ...input } });
}

async function getOwnedFarmOrThrow(farmerId: string, farmId: string) {
  const farm = await prisma.farm.findUnique({ where: { id: farmId } });
  if (!farm) throw ApiError.notFound('Farm not found');
  if (farm.farmerId !== farmerId) throw ApiError.forbidden('This farm belongs to another farmer');
  return farm;
}

export async function updateFarm(farmerId: string, farmId: string, input: UpdateFarmInput) {
  await getOwnedFarmOrThrow(farmerId, farmId);
  return prisma.farm.update({ where: { id: farmId }, data: input });
}

export async function deleteFarm(farmerId: string, farmId: string) {
  await getOwnedFarmOrThrow(farmerId, farmId);
  await prisma.farm.delete({ where: { id: farmId } });
}
