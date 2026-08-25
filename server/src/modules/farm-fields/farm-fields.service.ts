import { prisma } from '../../lib/prisma.js';
import { ApiError } from '../../lib/api-error.js';
import { checkFarmAccess } from '../../middleware/farm-access.js';
import type { CreateFieldInput, UpdateFieldInput } from './farm-fields.schemas.js';

export async function createField(userId: string, input: CreateFieldInput) {
  const access = await checkFarmAccess(userId, input.farmId);
  if (!access) throw ApiError.notFound('Farm not found');
  if (access.role === 'MANAGER' && !access.permissions.canManageWorkers) {
    throw ApiError.forbidden('You do not have permission to manage fields');
  }

  return prisma.farmField.create({
    data: {
      farmId: input.farmId,
      name: input.name,
      areaAcres: input.areaAcres,
      teaVariety: input.teaVariety,
      latitude: input.latitude,
      longitude: input.longitude,
      notes: input.notes,
    },
  });
}

export async function listFields(userId: string, farmId: string) {
  const access = await checkFarmAccess(userId, farmId);
  if (!access) throw ApiError.notFound('Farm not found');

  return prisma.farmField.findMany({
    where: { farmId },
    include: {
      _count: { select: { activities: true, productions: true, attendance: true } },
    },
    orderBy: { createdAt: 'asc' },
  });
}

export async function getField(userId: string, fieldId: string) {
  const field = await prisma.farmField.findUnique({
    where: { id: fieldId },
    include: {
      farm: true,
      _count: { select: { activities: true, productions: true, attendance: true } },
    },
  });
  if (!field) throw ApiError.notFound('Field not found');

  const access = await checkFarmAccess(userId, field.farmId);
  if (!access) throw ApiError.forbidden('Access denied');

  return field;
}

export async function updateField(userId: string, fieldId: string, input: UpdateFieldInput) {
  const field = await prisma.farmField.findUnique({ where: { id: fieldId } });
  if (!field) throw ApiError.notFound('Field not found');

  const access = await checkFarmAccess(userId, field.farmId);
  if (!access) throw ApiError.forbidden('Access denied');
  if (access.role === 'MANAGER' && !access.permissions.canManageWorkers) {
    throw ApiError.forbidden('You do not have permission to manage fields');
  }

  return prisma.farmField.update({
    where: { id: fieldId },
    data: input,
  });
}

export async function deleteField(userId: string, fieldId: string) {
  const field = await prisma.farmField.findUnique({ where: { id: fieldId } });
  if (!field) throw ApiError.notFound('Field not found');

  const access = await checkFarmAccess(userId, field.farmId);
  if (!access) throw ApiError.forbidden('Access denied');
  if (access.role === 'MANAGER' && !access.permissions.canManageWorkers) {
    throw ApiError.forbidden('You do not have permission to delete fields');
  }

  await prisma.farmField.delete({ where: { id: fieldId } });
  return { deleted: true };
}

export async function fieldStats(userId: string, farmId: string) {
  const access = await checkFarmAccess(userId, farmId);
  if (!access) throw ApiError.notFound('Farm not found');

  const fields = await prisma.farmField.findMany({
    where: { farmId },
    include: {
      _count: { select: { activities: true, productions: true } },
    },
  });

  const totalArea = fields.reduce((sum, f) => sum + Number(f.areaAcres ?? 0), 0);

  return {
    fields,
    totalFields: fields.length,
    totalArea,
  };
}
