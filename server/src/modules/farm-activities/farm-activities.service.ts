import { prisma } from '../../lib/prisma.js';
import { ApiError } from '../../lib/api-error.js';
import { checkFarmAccess } from '../../middleware/farm-access.js';
import type { CreateActivityInput, UpdateActivityInput } from './farm-activities.schemas.js';

const ACTIVITY_INCLUDE = {
  field: { select: { id: true, name: true } },
  workers: {
    include: { worker: { select: { id: true, name: true, role: true } } },
  },
  recordedBy: { select: { id: true, name: true } },
};

export async function createActivity(userId: string, input: CreateActivityInput) {
  const access = await checkFarmAccess(userId, input.farmId);
  if (!access) throw ApiError.notFound('Farm not found');
  if (access.role === 'MANAGER' && !access.permissions.canManageAttendance) {
    throw ApiError.forbidden('You do not have permission to record activities');
  }

  if (input.fieldId) {
    const field = await prisma.farmField.findFirst({
      where: { id: input.fieldId, farmId: input.farmId },
    });
    if (!field) throw ApiError.notFound('Field not found on this farm');
  }

  return prisma.farmActivity.create({
    data: {
      farmId: input.farmId,
      fieldId: input.fieldId ?? null,
      activityType: input.activityType,
      description: input.description,
      date: new Date(input.date),
      cost: input.cost,
      recordedById: userId,
      workers: input.workerIds?.length
        ? {
            create: input.workerIds.map((workerId) => ({ workerId })),
          }
        : undefined,
    },
    include: ACTIVITY_INCLUDE,
  });
}

export async function listActivities(userId: string, params: {
  farmId: string;
  fieldId?: string;
  activityType?: string;
  from?: string;
  to?: string;
  page?: number;
  limit?: number;
}) {
  const access = await checkFarmAccess(userId, params.farmId);
  if (!access) throw ApiError.notFound('Farm not found');

  const where: any = { farmId: params.farmId };
  if (params.fieldId) where.fieldId = params.fieldId;
  if (params.activityType) where.activityType = params.activityType;
  if (params.from || params.to) {
    where.date = {};
    if (params.from) where.date.gte = new Date(params.from);
    if (params.to) where.date.lte = new Date(params.to);
  }

  const page = params.page ?? 1;
  const limit = params.limit ?? 50;
  const skip = (page - 1) * limit;

  const [items, total] = await Promise.all([
    prisma.farmActivity.findMany({
      where,
      include: ACTIVITY_INCLUDE,
      orderBy: { date: 'desc' },
      skip,
      take: limit,
    }),
    prisma.farmActivity.count({ where }),
  ]);

  return {
    activities: items,
    pagination: { page, total, pages: Math.ceil(total / limit) },
  };
}

export async function getActivity(userId: string, activityId: string) {
  const activity = await prisma.farmActivity.findUnique({
    where: { id: activityId },
    include: { ...ACTIVITY_INCLUDE, farm: true },
  });
  if (!activity) throw ApiError.notFound('Activity not found');

  const access = await checkFarmAccess(userId, activity.farmId);
  if (!access) throw ApiError.forbidden('Access denied');

  return activity;
}

export async function updateActivity(userId: string, activityId: string, input: UpdateActivityInput) {
  const existing = await prisma.farmActivity.findUnique({ where: { id: activityId } });
  if (!existing) throw ApiError.notFound('Activity not found');

  const access = await checkFarmAccess(userId, existing.farmId);
  if (!access) throw ApiError.forbidden('Access denied');
  if (access.role === 'MANAGER' && !access.permissions.canManageAttendance) {
    throw ApiError.forbidden('You do not have permission to update activities');
  }

  const data: any = { ...input };
  if (input.date) data.date = new Date(input.date);
  if ('fieldId' in input) data.fieldId = input.fieldId ?? null;

  if (input.workerIds !== undefined) {
    await prisma.farmActivityWorker.deleteMany({ where: { activityId } });
    if (input.workerIds.length > 0) {
      await prisma.farmActivityWorker.createMany({
        data: input.workerIds.map((workerId) => ({ activityId, workerId })),
      });
    }
  }

  delete data.workerIds;

  return prisma.farmActivity.update({
    where: { id: activityId },
    data,
    include: ACTIVITY_INCLUDE,
  });
}

export async function deleteActivity(userId: string, activityId: string) {
  const existing = await prisma.farmActivity.findUnique({ where: { id: activityId } });
  if (!existing) throw ApiError.notFound('Activity not found');

  const access = await checkFarmAccess(userId, existing.farmId);
  if (!access) throw ApiError.forbidden('Access denied');
  if (access.role === 'MANAGER' && !access.permissions.canManageAttendance) {
    throw ApiError.forbidden('You do not have permission to delete activities');
  }

  await prisma.farmActivity.delete({ where: { id: activityId } });
  return { deleted: true };
}

export async function activitySummary(userId: string, farmId: string, from?: string, to?: string) {
  const access = await checkFarmAccess(userId, farmId);
  if (!access) throw ApiError.notFound('Farm not found');

  const where: any = { farmId };
  if (from || to) {
    where.date = {};
    if (from) where.date.gte = new Date(from);
    if (to) where.date.lte = new Date(to);
  }

  const activities = await prisma.farmActivity.findMany({
    where,
    select: { activityType: true, cost: true, fieldId: true, date: true },
  });

  const byType: Record<string, { count: number; totalCost: number }> = {};
  let totalCost = 0;

  for (const a of activities) {
    if (!byType[a.activityType]) {
      byType[a.activityType] = { count: 0, totalCost: 0 };
    }
    byType[a.activityType].count++;
    const cost = Number(a.cost ?? 0);
    byType[a.activityType].totalCost += cost;
    totalCost += cost;
  }

  return {
    totalActivities: activities.length,
    totalCost,
    byType,
  };
}
