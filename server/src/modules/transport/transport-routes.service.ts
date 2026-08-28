import { Prisma } from '../../generated/prisma/client.js';
import { prisma } from '../../lib/prisma.js';
import { ApiError } from '../../lib/api-error.js';
import { publish } from '../../lib/event-bus.js';
import { createNotification } from '../notifications/notifications.service.js';
import type {
  CreateRouteInput,
  AssignRouteInput,
} from './transport.schemas.js';

export async function resolveDriverByUser(userId: string): Promise<{ id: string } | null> {
  return prisma.transportDriver.findUnique({ where: { userId }, select: { id: true } });
}

const routeInclude = {
  driver: true,
  vehicle: true,
  pickups: {
    include: { farm: true, loadingRecord: true },
    orderBy: { createdAt: 'asc' as const },
  },
} satisfies Prisma.TransportRouteInclude;

function routeOwnerQuery(ownerId: string) {
  return { createdById: ownerId };
}

export async function createRoute(ownerId: string, input: CreateRouteInput) {
  const farmIds = input.stops.map((s) => s.farmId);
  const farms = await prisma.farm.findMany({ where: { id: { in: farmIds } } });
  if (farms.length !== new Set(farmIds).size) {
    throw ApiError.badRequest('One or more farms could not be found');
  }

  if (input.vehicleId) {
    const vehicle = await prisma.transportVehicle.findFirst({
      where: { id: input.vehicleId, ownerId },
    });
    if (!vehicle) throw ApiError.badRequest('Vehicle not found');
  }
  if (input.driverId) {
    const driver = await prisma.transportDriver.findFirst({
      where: { id: input.driverId, ownerId },
    });
    if (!driver) throw ApiError.badRequest('Driver not found');
  }

  const route = await prisma.transportRoute.create({
    data: {
      createdById: ownerId,
      name: input.name,
      destination: input.destination,
      routeDate: input.routeDate,
      driverId: input.driverId,
      vehicleId: input.vehicleId,
      notes: input.notes,
      status: input.driverId ? 'ASSIGNED' : 'PENDING',
      pickups: {
        create: input.stops.map((s) => ({
          farmId: s.farmId,
          destination: input.destination,
          expectedKg: s.expectedKg,
          pickupDate: input.routeDate,
          notes: s.notes,
          status: 'ASSIGNED',
          createdById: ownerId,
          driverId: input.driverId,
          vehicleId: input.vehicleId,
        })),
      },
    },
    include: routeInclude,
  });

  if (input.driverId && route.driver) {
    await createNotification({
      userId: route.driver.userId,
      title: 'New route assigned',
      body: `Route "${input.name}" (${input.stops.length} stops) has been assigned to you.`,
      type: 'TRANSPORT_ROUTE',
      metadata: { routeId: route.id },
    });
    publish({
      type: 'transport:route',
      userId: route.driver.userId,
      payload: { routeId: route.id, action: 'assigned' },
    });
  }

  return route;
}

export async function listRoutes(ownerId: string) {
  const routes = await prisma.transportRoute.findMany({
    where: routeOwnerQuery(ownerId),
    orderBy: { createdAt: 'desc' },
    include: routeInclude,
  });
  return routes.map(serializeRoute);
}

export async function getRoute(id: string, ownerId: string) {
  const route = await prisma.transportRoute.findFirst({
    where: { id, ...routeOwnerQuery(ownerId) },
    include: routeInclude,
  });
  if (!route) throw ApiError.notFound('Route not found');
  return serializeRoute(route);
}

export async function assignRoute(id: string, ownerId: string, input: AssignRouteInput) {
  const route = await prisma.transportRoute.findFirst({
    where: { id, ...routeOwnerQuery(ownerId) },
    include: { driver: true },
  });
  if (!route) throw ApiError.notFound('Route not found');
  if (route.status === 'COMPLETED' || route.status === 'CANCELLED') {
    throw ApiError.badRequest('Cannot assign a completed or cancelled route');
  }

  const driver = await prisma.transportDriver.findFirst({
    where: { id: input.driverId, ownerId },
  });
  if (!driver) throw ApiError.badRequest('Driver not found');

  let vehicleId = route.vehicleId;
  if (input.vehicleId) {
    const vehicle = await prisma.transportVehicle.findFirst({
      where: { id: input.vehicleId, ownerId },
    });
    if (!vehicle) throw ApiError.badRequest('Vehicle not found');
    vehicleId = input.vehicleId;
  }

  await prisma.transportRoute.update({
    where: { id },
    data: { driverId: driver.id, vehicleId, status: 'ASSIGNED' },
  });

  await prisma.transportPickup.updateMany({
    where: { routeId: id, status: { notIn: ['DELIVERED', 'CANCELLED'] as any } },
    data: { driverId: driver.id, vehicleId, status: 'ASSIGNED' as any },
  });

  const refreshed = await prisma.transportRoute.findFirst({
    where: { id, ...routeOwnerQuery(ownerId) },
    include: routeInclude,
  });

  await createNotification({
    userId: driver.userId,
    title: 'Route assigned to you',
    body: `Route "${route.name}" has been assigned to you.`,
    type: 'TRANSPORT_ROUTE',
    metadata: { routeId: id },
  });
  publish({
    type: 'transport:route',
    userId: driver.userId,
    payload: { routeId: id, action: 'assigned' },
  });

  return serializeRoute(refreshed);
}

export async function cancelRoute(id: string, ownerId: string) {
  const route = await prisma.transportRoute.findFirst({
    where: { id, ...routeOwnerQuery(ownerId) },
  });
  if (!route) throw ApiError.notFound('Route not found');

  const updated = await prisma.transportRoute.update({
    where: { id },
    data: { status: 'CANCELLED' },
    include: routeInclude,
  });
  await prisma.transportPickup.updateMany({
    where: { routeId: id, status: { notIn: ['DELIVERED', 'CANCELLED'] } },
    data: { status: 'CANCELLED' as any },
  });
  return serializeRoute(updated);
}

export async function getDriverRoutes(userId: string) {
  const driver = await resolveDriverByUser(userId);
  if (!driver) return [];
  const routes = await prisma.transportRoute.findMany({
    where: { driverId: driver.id, status: { notIn: ['COMPLETED', 'CANCELLED'] } },
    orderBy: { routeDate: 'asc' },
    include: routeInclude,
  });
  return routes.map(serializeRoute);
}

export async function driverAcceptRoute(id: string, userId: string) {
  const driver = await resolveDriverByUser(userId);
  if (!driver) throw ApiError.forbidden('No driver profile linked to this account');

  const route = await prisma.transportRoute.findFirst({
    where: { id, driverId: driver.id, status: 'ASSIGNED' },
  });
  if (!route) throw ApiError.notFound('Route not found or not assigned to you');

  const updated = await prisma.transportRoute.update({
    where: { id },
    data: { status: 'IN_PROGRESS' },
    include: routeInclude,
  });
  await prisma.transportPickup.updateMany({
    where: { routeId: id, status: 'ASSIGNED' },
    data: { status: 'ACCEPTED' as any },
  });
  return serializeRoute(updated);
}

function serializeRoute(route: any) {
  const stops = route.pickups ?? [];
  const loadedKg = stops.reduce((sum: number, p: any) => {
    const v = Number(p.loadingRecord?.actualKg ?? 0);
    return sum + (Number.isFinite(v) ? v : 0);
  }, 0);
  const expectedKg = stops.reduce((sum: number, p: any) => sum + Number(p.expectedKg ?? 0), 0);
  const capacityKg = route.vehicle ? Number(route.vehicle.capacityKg ?? 0) : null;
  const doneStops = stops.filter((p: any) => p.status === 'DELIVERED' || p.status === 'LOADED').length;

  return {
    ...route,
    expectedKg,
    loadedKg,
    remainingKg: capacityKg != null ? Math.max(0, capacityKg - loadedKg) : null,
    capacityKg,
    full: capacityKg != null && loadedKg >= capacityKg,
    stopsCount: stops.length,
    doneStops,
  };
}
