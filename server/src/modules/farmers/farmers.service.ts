import { VerificationStatus } from '../../generated/prisma/client.js';
import { prisma } from '../../lib/prisma.js';
import { ApiError } from '../../lib/api-error.js';
import { normalizeKenyanPhone } from '../../utils/phone.js';
import { haversineDistanceKm } from '../../utils/geo.js';
import type {
  ListFarmersInput,
  UpdateFarmerProfileInput,
  VerificationInput,
} from './farmers.schemas.js';

type AuthUser = { id: string; role: string };

const farmerInclude = {
  farmerProfile: true,
  farms: {
    select: {
      id: true,
      name: true,
      sizeAcres: true,
      location: true,
      teaVariety: true,
    },
  },
} as const;

function withDistance<T extends { latitude: number | null; longitude: number | null }>(
  item: T,
  lat?: number,
  lng?: number,
): T & { distanceKm: number | null } {
  if (
    lat !== undefined &&
    lng !== undefined &&
    item.latitude !== null &&
    item.longitude !== null
  ) {
    return { ...item, distanceKm: haversineDistanceKm(lat, lng, item.latitude, item.longitude) };
  }
  return { ...item, distanceKm: null };
}

export async function getMyProfile(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: { farmerProfile: true },
  });
  if (!user) throw ApiError.notFound('User not found');
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    createdAt: user.createdAt,
    profile: user.farmerProfile,
  };
}

export async function updateMyProfile(userId: string, input: UpdateFarmerProfileInput) {
  const { mpesaPhone, ...rest } = input;
  const data = {
    ...rest,
    ...(mpesaPhone && { mpesaPhone: normalizeKenyanPhone(mpesaPhone) }),
  };

  return prisma.farmerProfile.upsert({
    where: { userId },
    update: data,
    create: { userId, ...data },
  });
}

export async function listFarmers(user: AuthUser, input: ListFarmersInput) {
  const searchWhere = input.search
    ? {
        OR: [
          { name: { contains: input.search, mode: 'insensitive' as const } },
          { farmerProfile: { farmName: { contains: input.search, mode: 'insensitive' as const } } },
          { farmerProfile: { location: { contains: input.search, mode: 'insensitive' as const } } },
        ],
      }
    : {};

  const verificationWhere =
    user.role === 'ADMIN' && input.verification
      ? { farmerProfile: { verificationStatus: input.verification } }
      : {};

  const buyerProfilePromise =
    user.role === 'BUYER'
      ? prisma.buyerProfile.findUnique({ where: { userId: user.id } })
      : Promise.resolve(null);

  const [users, total, buyerProfile] = await Promise.all([
    prisma.user.findMany({
      where: {
        role: 'FARMER',
        status: 'ACTIVE',
        ...searchWhere,
        ...verificationWhere,
      },
      include: farmerInclude,
      orderBy: { createdAt: 'desc' },
      skip: (input.page - 1) * input.limit,
      take: input.limit,
    }),
    prisma.user.count({
      where: { role: 'FARMER', status: 'ACTIVE', ...searchWhere, ...verificationWhere },
    }),
    buyerProfilePromise,
  ]);

  let farmers = users.map((u) => ({
    id: u.id,
    name: u.name,
    phone: u.phone,
    farmName: u.farmerProfile?.farmName ?? null,
    location: u.farmerProfile?.location ?? null,
    latitude: u.farmerProfile?.latitude ?? null,
    longitude: u.farmerProfile?.longitude ?? null,
    farmSizeAcres: u.farmerProfile?.farmSizeAcres ?? null,
    teaVariety: u.farmerProfile?.teaVariety ?? null,
    verificationStatus: u.farmerProfile?.verificationStatus ?? VerificationStatus.PENDING,
    farms: u.farms,
    distanceKm: null as number | null,
  }));

  if (input.lat !== undefined && input.lng !== undefined) {
    farmers = farmers.map((f) => withDistance(f, input.lat, input.lng));
    if (input.radiusKm) {
      farmers = farmers.filter(
        (f) => f.distanceKm !== null && f.distanceKm <= input.radiusKm!,
      );
    }
    farmers.sort((a, b) => (a.distanceKm ?? Infinity) - (b.distanceKm ?? Infinity));
  }

  const activeAvailability = await prisma.teaAvailability.groupBy({
    by: ['farmerId'],
    where: { farmerId: { in: farmers.map((f) => f.id) }, status: 'AVAILABLE' },
    _sum: { estimatedKg: true },
  });
  const kgByFarmer = new Map(activeAvailability.map((r) => [r.farmerId, r._sum.estimatedKg?.toNumber() ?? 0]));

  return {
    farmers: farmers.map((f) => ({ ...f, availableKg: kgByFarmer.get(f.id) ?? 0 })),
    buyerProfile,
    pagination: { page: input.page, limit: input.limit, total, pages: Math.ceil(total / input.limit) },
  };
}

export async function getFarmer(farmerId: string) {
  const farmer = await prisma.user.findFirst({
    where: { id: farmerId, role: 'FARMER' },
    include: farmerInclude,
  });
  if (!farmer) throw ApiError.notFound('Farmer not found');

  const availability = await prisma.teaAvailability.aggregate({
    where: { farmerId, status: 'AVAILABLE' },
    _sum: { estimatedKg: true },
  });

  return {
    id: farmer.id,
    name: farmer.name,
    memberSince: farmer.createdAt,
    farmName: farmer.farmerProfile?.farmName ?? null,
    location: farmer.farmerProfile?.location ?? null,
    latitude: farmer.farmerProfile?.latitude ?? null,
    longitude: farmer.farmerProfile?.longitude ?? null,
    farmSizeAcres: farmer.farmerProfile?.farmSizeAcres ?? null,
    teaVariety: farmer.farmerProfile?.teaVariety ?? null,
    verificationStatus: farmer.farmerProfile?.verificationStatus ?? VerificationStatus.PENDING,
    availableKg: availability._sum.estimatedKg?.toNumber() ?? 0,
    farms: farmer.farms,
  };
}

export async function setVerification(admin: AuthUser, farmerId: string, input: VerificationInput) {
  const farmer = await prisma.user.findFirst({
    where: { id: farmerId, role: 'FARMER' },
    include: { farmerProfile: true },
  });
  if (!farmer?.farmerProfile) throw ApiError.notFound('Farmer or farmer profile not found');

  const updated = await prisma.farmerProfile.update({
    where: { userId: farmerId },
    data: { verificationStatus: input.status },
  });

  await prisma.auditLog.create({
    data: {
      userId: admin.id,
      action: `FARMER_VERIFICATION_${input.status}`,
      entity: 'farmer_profiles',
      entityId: updated.id,
      metadata: { farmerUserId: farmerId, reason: input.reason ?? null },
    },
  });

  await prisma.notification.create({
    data: {
      userId: farmerId,
      title:
        input.status === 'VERIFIED'
          ? 'Account verified'
          : input.status === 'REJECTED'
            ? 'Verification rejected'
            : 'Verification reset to pending',
      body:
        input.status === 'VERIFIED'
          ? 'Your farmer account has been verified. Buyers can now trust your listings.'
          : input.reason ?? 'Your verification status was updated by an administrator.',
      type: 'VERIFICATION',
    },
  });

  return updated;
}
