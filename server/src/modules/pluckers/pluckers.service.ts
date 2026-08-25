import { Prisma } from '../../generated/prisma/client.js';
import { prisma } from '../../lib/prisma.js';
import { ApiError } from '../../lib/api-error.js';
import type { PluckerProfileInput, ScheduleInput, ListPluckersQuery } from './pluckers.schemas.js';

function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number) {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export async function getMyProfile(userId: string) {
  return prisma.pluckerProfile.findUnique({
    where: { userId },
    include: { user: { select: { id: true, name: true, email: true, phone: true, status: true } } },
  });
}

export async function upsertMyProfile(userId: string, input: PluckerProfileInput) {
  return prisma.pluckerProfile.upsert({
    where: { userId },
    create: {
      userId,
      experienceYears: input.experienceYears ?? 0,
      dailyCapacityKg: input.dailyCapacityKg ?? 0,
      location: input.location,
      latitude: input.latitude,
      longitude: input.longitude,
      mpesaPhone: input.mpesaPhone,
      available: input.available ?? true,
    },
    update: {
      ...(input.experienceYears !== undefined && { experienceYears: input.experienceYears }),
      ...(input.dailyCapacityKg !== undefined && { dailyCapacityKg: input.dailyCapacityKg }),
      ...(input.location !== undefined && { location: input.location }),
      ...(input.latitude !== undefined && { latitude: input.latitude }),
      ...(input.longitude !== undefined && { longitude: input.longitude }),
      ...(input.mpesaPhone !== undefined && { mpesaPhone: input.mpesaPhone }),
      ...(input.available !== undefined && { available: input.available }),
    },
  });
}

export async function getMySchedule(userId: string) {
  return prisma.pluckerSchedule.findMany({
    where: { pluckerId: userId, active: true },
    orderBy: [{ dayOfWeek: 'asc' }, { startTime: 'asc' }],
  });
}

export async function addScheduleSlot(userId: string, input: ScheduleInput) {
  if (input.startTime >= input.endTime) {
    throw ApiError.badRequest('startTime must be before endTime');
  }
  const existing = await prisma.pluckerSchedule.findUnique({
    where: { pluckerId_dayOfWeek_startTime: { pluckerId: userId, dayOfWeek: input.dayOfWeek, startTime: input.startTime } },
  });
  if (existing) throw ApiError.conflict('This time slot already exists');

  return prisma.pluckerSchedule.create({
    data: { pluckerId: userId, dayOfWeek: input.dayOfWeek, startTime: input.startTime, endTime: input.endTime },
  });
}

export async function removeScheduleSlot(userId: string, slotId: string) {
  const slot = await prisma.pluckerSchedule.findUnique({ where: { id: slotId } });
  if (!slot) throw ApiError.notFound('Schedule slot not found');
  if (slot.pluckerId !== userId) throw ApiError.forbidden('Not your schedule');
  await prisma.pluckerSchedule.delete({ where: { id: slotId } });
}

export async function listPluckers(query: ListPluckersQuery) {
  const where: Prisma.UserWhereInput = {
    role: 'PLUCKER',
    status: 'ACTIVE',
    ...(query.search && { name: { contains: query.search, mode: 'insensitive' } }),
    ...(query.available !== undefined && {
      pluckerProfile: { available: query.available },
    }),
  };

  const users = await prisma.user.findMany({
    where,
    include: {
      pluckerProfile: true,
    },
    skip: (query.page - 1) * query.limit,
    take: query.limit,
    orderBy: { createdAt: 'desc' },
  });

  const total = await prisma.user.count({ where });

  const items = users
    .map((u) => {
      const profile = u.pluckerProfile;
      if (!profile) return null;
      let distanceKm: number | null = null;
      if (query.lat !== undefined && query.lng !== undefined && profile.latitude && profile.longitude) {
        distanceKm = Math.round(haversineKm(query.lat, query.lng, profile.latitude, profile.longitude) * 10) / 10;
      }
      if (query.radiusKm && distanceKm !== null && distanceKm > query.radiusKm) return null;
      return {
        id: u.id,
        name: u.name,
        phone: u.phone,
        experienceYears: profile.experienceYears,
        dailyCapacityKg: profile.dailyCapacityKg,
        location: profile.location,
        latitude: profile.latitude,
        longitude: profile.longitude,
        available: profile.available,
        rating: profile.rating,
        verified: profile.verified,
        distanceKm,
      };
    })
    .filter(Boolean);

  return {
    items,
    pagination: { page: query.page, limit: query.limit, total, pages: Math.ceil(total / query.limit) },
  };
}

export async function getPlucker(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId, role: 'PLUCKER' },
    include: {
      pluckerProfile: true,
      pluckerSchedule: { where: { active: true }, orderBy: [{ dayOfWeek: 'asc' }, { startTime: 'asc' }] },
      ratingsReceived: {
        select: { rating: true, comment: true, createdAt: true, fromUser: { select: { name: true } } },
        orderBy: { createdAt: 'desc' },
        take: 10,
      },
      jobApplications: {
        where: { status: 'COMPLETED' },
        select: { id: true },
      },
    },
  });
  if (!user) throw ApiError.notFound('Plucker not found');
  return user;
}
