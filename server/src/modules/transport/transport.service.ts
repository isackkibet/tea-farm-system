import { PickupStatus, Prisma } from '../../generated/prisma/client.js';
import { prisma } from '../../lib/prisma.js';
import { ApiError } from '../../lib/api-error.js';
import { publish } from '../../lib/event-bus.js';
import { createNotification } from '../notifications/notifications.service.js';
import type {
  CreateVehicleInput, UpdateVehicleInput,
  CreateDriverInput, UpdateDriverInput,
  CreatePickupInput, UpdatePickupStatusInput,
  AssignDriverInput, LocationUpdateInput,
  UpdateLoadingRecordInput,
} from './transport.schemas.js';

const VALID_TRANSITIONS: Record<string, string[]> = {
  ASSIGNED: ['ACCEPTED', 'CANCELLED'],
  ACCEPTED: ['ON_THE_WAY', 'CANCELLED'],
  ON_THE_WAY: ['ARRIVED', 'CANCELLED'],
  ARRIVED: ['LOADING', 'CANCELLED'],
  LOADING: ['LOADED'],
  LOADED: ['IN_TRANSIT'],
  IN_TRANSIT: ['DELIVERED'],
  DELIVERED: [],
  CANCELLED: [],
};

const STATUS_LABELS: Record<string, string> = {
  ASSIGNED: 'Assigned',
  ACCEPTED: 'Accepted',
  ON_THE_WAY: 'On the way',
  ARRIVED: 'Arrived at farm',
  LOADING: 'Loading tea',
  LOADED: 'Tea loaded',
  IN_TRANSIT: 'In transit to factory',
  DELIVERED: 'Delivered',
  CANCELLED: 'Cancelled',
};

// ── Vehicles ──────────────────────────────────────────────────────────────

export async function createVehicle(ownerId: string, input: CreateVehicleInput) {
  const existing = await prisma.transportVehicle.findFirst({
    where: { ownerId, registration: input.registration },
  });
  if (existing) throw ApiError.conflict('A vehicle with this registration already exists');

  return prisma.transportVehicle.create({
    data: { ownerId, ...input },
  });
}

export async function listVehicles(ownerId: string) {
  return prisma.transportVehicle.findMany({
    where: { ownerId },
    orderBy: { createdAt: 'desc' },
    include: { _count: { select: { pickups: true } } },
  });
}

export async function getVehicle(id: string, ownerId: string) {
  const vehicle = await prisma.transportVehicle.findFirst({
    where: { id, ownerId },
    include: {
      pickups: {
        orderBy: { createdAt: 'desc' },
        take: 10,
        include: { driver: true },
      },
    },
  });
  if (!vehicle) throw ApiError.notFound('Vehicle not found');
  return vehicle;
}

export async function updateVehicle(id: string, ownerId: string, input: UpdateVehicleInput) {
  const vehicle = await prisma.transportVehicle.findFirst({ where: { id, ownerId } });
  if (!vehicle) throw ApiError.notFound('Vehicle not found');

  return prisma.transportVehicle.update({
    where: { id },
    data: input,
  });
}

export async function deleteVehicle(id: string, ownerId: string) {
  const vehicle = await prisma.transportVehicle.findFirst({ where: { id, ownerId } });
  if (!vehicle) throw ApiError.notFound('Vehicle not found');

  const activePickup = await prisma.transportPickup.findFirst({
    where: { vehicleId: id, status: { notIn: ['DELIVERED', 'CANCELLED'] } },
  });
  if (activePickup) throw ApiError.conflict('Cannot delete a vehicle with active pickups');

  await prisma.transportVehicle.delete({ where: { id } });
  return { deleted: true };
}

// ── Drivers ───────────────────────────────────────────────────────────────

export async function createDriver(ownerId: string, input: CreateDriverInput) {
  const existing = await prisma.transportDriver.findFirst({
    where: { ownerId, phone: input.phone },
  });
  if (existing) throw ApiError.conflict('A driver with this phone number already exists');

  return prisma.transportDriver.create({
    data: {
      ownerId,
      userId: input.userId ?? ownerId,
      name: input.name,
      phone: input.phone,
      licenseNumber: input.licenseNumber,
      companyName: input.companyName,
      notes: input.notes,
    },
  });
}

export async function listDrivers(ownerId: string) {
  return prisma.transportDriver.findMany({
    where: { ownerId },
    orderBy: { createdAt: 'desc' },
    include: { _count: { select: { pickups: true } } },
  });
}

export async function getDriver(id: string, ownerId: string) {
  const driver = await prisma.transportDriver.findFirst({
    where: { id, ownerId },
    include: {
      pickups: {
        orderBy: { createdAt: 'desc' },
        take: 10,
        include: { vehicle: true, farm: { select: { id: true, name: true } } },
      },
    },
  });
  if (!driver) throw ApiError.notFound('Driver not found');
  return driver;
}

export async function updateDriver(id: string, ownerId: string, input: UpdateDriverInput) {
  const driver = await prisma.transportDriver.findFirst({ where: { id, ownerId } });
  if (!driver) throw ApiError.notFound('Driver not found');

  return prisma.transportDriver.update({
    where: { id },
    data: input,
  });
}

export async function deleteDriver(id: string, ownerId: string) {
  const driver = await prisma.transportDriver.findFirst({ where: { id, ownerId } });
  if (!driver) throw ApiError.notFound('Driver not found');

  const activePickup = await prisma.transportPickup.findFirst({
    where: { driverId: id, status: { notIn: ['DELIVERED', 'CANCELLED'] } },
  });
  if (activePickup) throw ApiError.conflict('Cannot delete a driver with active pickups');

  await prisma.transportDriver.delete({ where: { id } });
  return { deleted: true };
}

// ── Pickups ───────────────────────────────────────────────────────────────

export async function createPickup(createdById: string, input: CreatePickupInput) {
  const farm = await prisma.farm.findUnique({ where: { id: input.farmId } });
  if (!farm) throw ApiError.badRequest('Farm not found');
  if (farm.farmerId !== createdById) throw ApiError.forbidden('You can only create pickups for your own farms');

  if (input.driverId) {
    const driver = await prisma.transportDriver.findFirst({
      where: { id: input.driverId, ownerId: createdById },
    });
    if (!driver) throw ApiError.badRequest('Driver not found');
  }
  if (input.vehicleId) {
    const vehicle = await prisma.transportVehicle.findFirst({
      where: { id: input.vehicleId, ownerId: createdById },
    });
    if (!vehicle) throw ApiError.badRequest('Vehicle not found');
  }

  const pickup = await prisma.transportPickup.create({
    data: {
      farmId: input.farmId,
      createdById,
      driverId: input.driverId ?? null,
      vehicleId: input.vehicleId ?? null,
      destination: input.destination,
      expectedKg: input.expectedKg,
      pickupDate: input.pickupDate,
      notes: input.notes,
      farmLatitude: farm.latitude,
      farmLongitude: farm.longitude,
      status: input.driverId ? 'ASSIGNED' : 'ASSIGNED',
    },
    include: {
      farm: { select: { id: true, name: true, latitude: true, longitude: true } },
      driver: true,
      vehicle: true,
    },
  });

  await prisma.transportStatusLog.create({
    data: { pickupId: pickup.id, status: 'ASSIGNED', note: 'Pickup created' },
  });

  if (input.driverId && pickup.driver) {
    await createNotification({
      userId: pickup.driver.userId,
      title: 'New pickup assigned',
      body: `Pickup at ${farm.name} for ${input.expectedKg} KG of tea. Destination: ${input.destination}`,
      type: 'TRANSPORT_PICKUP',
      metadata: { pickupId: pickup.id },
    });
  }

  return pickup;
}

export async function listPickups(ownerId: string, params?: { status?: string; farmId?: string }) {
  const where: Prisma.TransportPickupWhereInput = { createdById: ownerId };
  if (params?.status) where.status = params.status as PickupStatus;
  if (params?.farmId) where.farmId = params.farmId;

  return prisma.transportPickup.findMany({
    where,
    orderBy: { createdAt: 'desc' },
    include: {
      farm: { select: { id: true, name: true, location: true } },
      driver: true,
      vehicle: true,
      loadingRecord: true,
    },
  });
}

export async function getPickup(id: string, userId: string) {
  const pickup = await prisma.transportPickup.findUnique({
    where: { id },
    include: {
      farm: { select: { id: true, name: true, location: true, latitude: true, longitude: true } },
      createdBy: { select: { id: true, name: true, phone: true } },
      driver: true,
      vehicle: true,
      statusLogs: { orderBy: { timestamp: 'desc' } },
      locations: { orderBy: { recordedAt: 'desc' }, take: 50 },
      loadingRecord: true,
    },
  });
  if (!pickup) throw ApiError.notFound('Pickup not found');
  if (pickup.createdById !== userId) throw ApiError.forbidden('Access denied');
  return pickup;
}

export async function updatePickupStatus(id: string, userId: string, input: UpdatePickupStatusInput) {
  const pickup = await prisma.transportPickup.findUnique({ where: { id } });
  if (!pickup) throw ApiError.notFound('Pickup not found');
  const driver = await resolveDriverByUser(userId);
  const isCreator = pickup.createdById === userId;
  const isAssignedDriver = !!driver && pickup.driverId === driver.id;
  if (!isCreator && !isAssignedDriver) {
    throw ApiError.forbidden('Access denied');
  }

  const allowed = VALID_TRANSITIONS[pickup.status];
  if (!allowed || !allowed.includes(input.status)) {
    throw ApiError.badRequest(`Cannot transition from ${STATUS_LABELS[pickup.status]} to ${STATUS_LABELS[input.status]}`);
  }

  const updated = await prisma.transportPickup.update({
    where: { id },
    data: { status: input.status as PickupStatus },
    include: {
      farm: { select: { id: true, name: true } },
      driver: true,
      vehicle: true,
    },
  });

  if (input.status === 'LOADED' && input.actualKg != null) {
    await prisma.transportLoadingRecord.upsert({
      where: { pickupId: id },
      update: {
        actualKg: input.actualKg,
        loadingFinishedAt: input.actualKg != null ? new Date() : undefined,
      },
      create: {
        pickupId: id,
        expectedKg: pickup.expectedKg,
        actualKg: input.actualKg,
        loadingFinishedAt: new Date(),
      },
    });
  }

  await prisma.transportStatusLog.create({
    data: { pickupId: id, status: input.status as PickupStatus, note: input.note },
  });

  const farm = await prisma.farm.findUnique({ where: { id: pickup.farmId }, select: { name: true } });
  const title = `Pickup ${STATUS_LABELS[input.status]}`;
  const body = `Pickup at ${farm?.name ?? 'farm'} is now: ${STATUS_LABELS[input.status]}`;

  if (pickup.createdById !== userId) {
    await createNotification({
      userId: pickup.createdById,
      title,
      body,
      type: 'TRANSPORT_STATUS',
      metadata: { pickupId: id, status: input.status },
    });
  }
  if (updated.driver && updated.driver.userId !== userId) {
    await createNotification({
      userId: updated.driver.userId,
      title,
      body,
      type: 'TRANSPORT_STATUS',
      metadata: { pickupId: id, status: input.status },
    });
  }

  publish({
    type: 'transport:status',
    userId: pickup.createdById,
    payload: { pickupId: id, status: input.status, farmName: farm?.name },
  });

  if (updated.driver && updated.driver.userId !== userId) {
    publish({
      type: 'transport:status',
      userId: updated.driver.userId,
      payload: { pickupId: id, status: input.status, farmName: farm?.name },
    });
  }

  return updated;
}

export async function assignDriver(pickupId: string, ownerId: string, input: AssignDriverInput) {
  const pickup = await prisma.transportPickup.findFirst({
    where: { id: pickupId, createdById: ownerId },
  });
  if (!pickup) throw ApiError.notFound('Pickup not found');

  const driver = await prisma.transportDriver.findFirst({
    where: { id: input.driverId, ownerId },
  });
  if (!driver) throw ApiError.badRequest('Driver not found');

  if (input.vehicleId) {
    const vehicle = await prisma.transportVehicle.findFirst({
      where: { id: input.vehicleId, ownerId },
    });
    if (!vehicle) throw ApiError.badRequest('Vehicle not found');
  }

  const updated = await prisma.transportPickup.update({
    where: { id: pickupId },
    data: {
      driverId: input.driverId,
      vehicleId: input.vehicleId ?? pickup.vehicleId,
    },
    include: { driver: true, vehicle: true },
  });

  await prisma.transportStatusLog.create({
    data: { pickupId, status: 'ASSIGNED', note: `Assigned to ${driver.name}` },
  });

  await createNotification({
    userId: driver.userId,
    title: 'Pickup assigned to you',
    body: `You have been assigned a pickup. Check your dashboard for details.`,
    type: 'TRANSPORT_ASSIGNED',
    metadata: { pickupId },
  });

  return updated;
}

// ── Location Tracking ─────────────────────────────────────────────────────

export async function updateDriverLocation(pickupId: string, userId: string, input: LocationUpdateInput) {
  const driver = await resolveDriverByUser(userId);
  if (!driver) throw ApiError.forbidden('No driver profile linked to this account');
  const pickup = await prisma.transportPickup.findFirst({
    where: { id: pickupId, driverId: driver.id },
  });
  if (!pickup) throw ApiError.notFound('Pickup not found or not assigned to you');

  await prisma.transportLocation.create({
    data: {
      pickupId,
      latitude: input.latitude,
      longitude: input.longitude,
      speed: input.speed,
      mode: input.mode,
    },
  });

  publish({
    type: 'transport:location',
    userId: pickup.createdById,
    payload: {
      pickupId,
      latitude: input.latitude,
      longitude: input.longitude,
      speed: input.speed,
      mode: input.mode,
    },
  });

  return { received: true };
}

async function driverAccessWhere(userId: string): Promise<Prisma.TransportPickupWhereInput> {
  const driver = await resolveDriverByUser(userId);
  return {
    OR: [{ createdById: userId }, driver ? { driverId: driver.id } : { driverId: null }],
  };
}

export async function getPickupLocations(pickupId: string, userId: string) {
  const where = await driverAccessWhere(userId);
  where.id = pickupId;
  const pickup = await prisma.transportPickup.findFirst({ where });
  if (!pickup) throw ApiError.notFound('Pickup not found');

  return prisma.transportLocation.findMany({
    where: { pickupId },
    orderBy: { recordedAt: 'asc' },
  });
}

export async function getLatestLocation(pickupId: string, userId: string) {
  const where = await driverAccessWhere(userId);
  where.id = pickupId;
  const pickup = await prisma.transportPickup.findFirst({ where });
  if (!pickup) throw ApiError.notFound('Pickup not found');

  const location = await prisma.transportLocation.findFirst({
    where: { pickupId },
    orderBy: { recordedAt: 'desc' },
  });

  return { location: location ?? null };
}

// ── Loading Records ───────────────────────────────────────────────────────

export async function upsertLoadingRecord(pickupId: string, userId: string, input: UpdateLoadingRecordInput) {
  const where = await driverAccessWhere(userId);
  where.id = pickupId;
  const pickup = await prisma.transportPickup.findFirst({
    where,
    include: { farm: { select: { name: true } } },
  });
  if (!pickup) throw ApiError.notFound('Pickup not found');

  const record = await prisma.transportLoadingRecord.upsert({
    where: { pickupId },
    update: input,
    create: {
      pickupId,
      expectedKg: pickup.expectedKg,
      ...input,
    },
  });

  return record;
}

export async function getLoadingRecord(pickupId: string, userId: string) {
  const where = await driverAccessWhere(userId);
  where.id = pickupId;
  const pickup = await prisma.transportPickup.findFirst({ where });
  if (!pickup) throw ApiError.notFound('Pickup not found');

  const record = await prisma.transportLoadingRecord.findUnique({
    where: { pickupId },
  });

  return { record: record ?? null };
}

// ── Dashboard Stats ───────────────────────────────────────────────────────

export async function getTransportStats(ownerId: string) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const [totalVehicles, totalDrivers, activePickups, todayPickups, completedToday] = await Promise.all([
    prisma.transportVehicle.count({ where: { ownerId } }),
    prisma.transportDriver.count({ where: { ownerId } }),
    prisma.transportPickup.count({
      where: {
        createdById: ownerId,
        status: { notIn: ['DELIVERED', 'CANCELLED'] },
      },
    }),
    prisma.transportPickup.count({
      where: {
        createdById: ownerId,
        pickupDate: { gte: today },
      },
    }),
    prisma.transportPickup.count({
      where: {
        createdById: ownerId,
        status: 'DELIVERED',
        updatedAt: { gte: today },
      },
    }),
  ]);

  const activePickupList = await prisma.transportPickup.findMany({
    where: {
      createdById: ownerId,
      status: { notIn: ['DELIVERED', 'CANCELLED'] },
    },
    orderBy: { pickupDate: 'asc' },
    include: {
      farm: { select: { id: true, name: true } },
      driver: true,
      vehicle: true,
      locations: { orderBy: { recordedAt: 'desc' }, take: 1 },
    },
  });

  return {
    totalVehicles,
    totalDrivers,
    activePickups,
    todayPickups,
    completedToday,
    activePickupList,
  };
}

// ── Driver resolution (driverId on pickups is a TransportDriver.id) ───────

async function resolveDriverByUser(userId: string): Promise<{ id: string } | null> {
  return prisma.transportDriver.findUnique({ where: { userId }, select: { id: true } });
}

// ── Driver App Endpoints (prepared for Expo) ──────────────────────────────

export async function getDriverPickups(userId: string) {
  const driver = await resolveDriverByUser(userId);
  if (!driver) return [];
  return prisma.transportPickup.findMany({
    where: { driverId: driver.id, status: { notIn: ['DELIVERED', 'CANCELLED'] } },
    orderBy: { pickupDate: 'asc' },
    include: {
      farm: { select: { id: true, name: true, location: true, latitude: true, longitude: true } },
      vehicle: true,
      loadingRecord: true,
    },
  });
}

export async function getDriverPickupDetail(pickupId: string, userId: string) {
  const driver = await resolveDriverByUser(userId);
  if (!driver) throw ApiError.forbidden('No driver profile linked to this account');
  const pickup = await prisma.transportPickup.findFirst({
    where: { id: pickupId, driverId: driver.id },
    include: {
      farm: { select: { id: true, name: true, location: true, latitude: true, longitude: true } },
      vehicle: true,
      loadingRecord: true,
      statusLogs: { orderBy: { timestamp: 'desc' } },
    },
  });
  if (!pickup) throw ApiError.notFound('Pickup not found');
  return pickup;
}
