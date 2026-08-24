import { prisma } from '../../lib/prisma.js';
import { ApiError } from '../../lib/api-error.js';
import { haversineDistanceKm } from '../../utils/geo.js';
import type {
  AvailableQueryInput,
  CreateAvailabilityInput,
  UpdateAvailabilityInput,
} from './tea.schemas.js';

async function sweepExpired() {
  const cutoff = new Date(Date.now() - 24 * 60 * 60 * 1000);
  await prisma.teaAvailability.updateMany({
    where: { status: 'AVAILABLE', availableDate: { lt: cutoff } },
    data: { status: 'EXPIRED' },
  });
}

export async function create(farmerId: string, input: CreateAvailabilityInput) {
  const profile = await prisma.farmerProfile.findUnique({ where: { userId: farmerId } });

  return prisma.teaAvailability.create({
    data: {
      farmerId,
      estimatedKg: input.estimatedKg,
      availableDate: input.availableDate,
      latitude: input.latitude ?? profile?.latitude ?? null,
      longitude: input.longitude ?? profile?.longitude ?? null,
    },
    include: { farmer: { select: { id: true, name: true } } },
  });
}

export async function listMine(farmerId: string) {
  return prisma.teaAvailability.findMany({
    where: { farmerId },
    orderBy: [{ status: 'asc' }, { availableDate: 'desc' }],
    take: 100,
  });
}

export async function updateOwn(farmerId: string, id: string, input: UpdateAvailabilityInput) {
  const post = await prisma.teaAvailability.findUnique({ where: { id } });
  if (!post) throw ApiError.notFound('Availability post not found');
  if (post.farmerId !== farmerId) throw ApiError.forbidden('This post belongs to another farmer');
  if (post.status === 'COLLECTED') throw ApiError.conflict('Collected posts cannot be modified');

  return prisma.teaAvailability.update({ where: { id }, data: input });
}

export async function deleteOwn(farmerId: string, id: string) {
  const post = await prisma.teaAvailability.findUnique({ where: { id } });
  if (!post) throw ApiError.notFound('Availability post not found');
  if (post.farmerId !== farmerId) throw ApiError.forbidden('This post belongs to another farmer');
  if (post.status === 'RESERVED' || post.status === 'COLLECTED') {
    throw ApiError.conflict('Reserved or collected posts cannot be deleted');
  }
  await prisma.teaAvailability.delete({ where: { id } });
}

export async function listAvailable(user: { id: string; role: string }, query: AvailableQueryInput) {
  await sweepExpired();

  const where = {
    status: 'AVAILABLE' as const,
    ...(query.minKg && { estimatedKg: { gte: query.minKg } }),
  };

  const [posts, total] = await Promise.all([
    prisma.teaAvailability.findMany({
      where,
      include: {
        farmer: {
          select: {
            id: true,
            name: true,
            farmerProfile: {
              select: {
                farmName: true,
                location: true,
                latitude: true,
                longitude: true,
                verificationStatus: true,
              },
            },
          },
        },
      },
      orderBy: { availableDate: 'asc' },
      skip: (query.page - 1) * query.limit,
      take: query.limit,
    }),
    prisma.teaAvailability.count({ where }),
  ]);

  let items = posts.map((p) => {
    const lat = p.latitude ?? p.farmer.farmerProfile?.latitude ?? null;
    const lng = p.longitude ?? p.farmer.farmerProfile?.longitude ?? null;
    return {
      id: p.id,
      farmerId: p.farmer.id,
      farmerName: p.farmer.name,
      farmName: p.farmer.farmerProfile?.farmName ?? null,
      location: p.farmer.farmerProfile?.location ?? null,
      verified: p.farmer.farmerProfile?.verificationStatus === 'VERIFIED',
      estimatedKg: p.estimatedKg.toNumber(),
      availableDate: p.availableDate,
      distanceKm:
        query.lat !== undefined &&
        query.lng !== undefined &&
        lat !== null &&
        lng !== null
          ? Math.round(haversineDistanceKm(query.lat, query.lng, lat, lng) * 10) / 10
          : null,
    };
  });

  if (query.radiusKm && query.lat !== undefined && query.lng !== undefined) {
    items = items.filter(
      (i) => i.distanceKm !== null && i.distanceKm <= query.radiusKm!,
    );
  }
  if (items.some((i) => i.distanceKm !== null)) {
    items.sort((a, b) => (a.distanceKm ?? Infinity) - (b.distanceKm ?? Infinity));
  }

  return { items, pagination: { page: query.page, limit: query.limit, total } };
}
