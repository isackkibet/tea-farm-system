import { Prisma, CollectionRequestStatus } from '../../generated/prisma/client.js';
import { prisma } from '../../lib/prisma.js';
import { ApiError } from '../../lib/api-error.js';
import type { CreateRequestInput, ListRequestsQuery } from './requests.schemas.js';

type AuthUser = { id: string; role: string };

import { createNotification } from '../notifications/notifications.service.js';

const notify = (userId: string, title: string, body: string, type: string) =>
  createNotification({ userId, title, body, type });

export async function create(farmerId: string, input: CreateRequestInput) {
  const buyer = await prisma.user.findFirst({
    where: { id: input.buyerId, role: 'BUYER', status: 'ACTIVE' },
  });
  if (!buyer) throw ApiError.badRequest('Selected buyer does not exist or is not active');

  const request = await prisma.collectionRequest.create({
    data: {
      farmerId,
      buyerId: input.buyerId,
      estimatedKg: input.estimatedKg,
      requestedDate: input.requestedDate,
      location: input.location,
    },
    include: {
      farmer: { select: { id: true, name: true, phone: true } },
      buyer: { select: { id: true, name: true, phone: true } },
    },
  });

  await notify(
    input.buyerId,
    'New collection request',
    `${request.farmer.name} has ${input.estimatedKg} KG of tea ready for collection on ${new Date(input.requestedDate).toLocaleDateString()}.`,
    'COLLECTION_REQUEST',
  );

  return request;
}

function scopeWhere(user: AuthUser): Prisma.CollectionRequestWhereInput {
  if (user.role === 'ADMIN') return {};
  if (user.role === 'FARMER') return { farmerId: user.id };
  return { buyerId: user.id };
}

export async function list(user: AuthUser, query: ListRequestsQuery) {
  const where: Prisma.CollectionRequestWhereInput = {
    ...scopeWhere(user),
    ...(query.status && { status: query.status }),
  };

  const [items, total] = await Promise.all([
    prisma.collectionRequest.findMany({
      where,
      include: {
        farmer: { select: { id: true, name: true, phone: true, farmerProfile: { select: { farmName: true, location: true } } } },
        buyer: { select: { id: true, name: true, phone: true } },
      },
      orderBy: { createdAt: 'desc' },
      skip: (query.page - 1) * query.limit,
      take: query.limit,
    }),
    prisma.collectionRequest.count({ where }),
  ]);

  return {
    items,
    pagination: { page: query.page, limit: query.limit, total, pages: Math.ceil(total / query.limit) },
  };
}

export async function getOne(id: string, user: AuthUser) {
  const request = await prisma.collectionRequest.findUnique({
    where: { id },
    include: {
      farmer: { select: { id: true, name: true, phone: true, farmerProfile: { select: { farmName: true, location: true, latitude: true, longitude: true } } } },
      buyer: { select: { id: true, name: true, phone: true } },
    },
  });
  if (!request) throw ApiError.notFound('Collection request not found');
  if (user.role !== 'ADMIN' && request.farmerId !== user.id && request.buyerId !== user.id) {
    throw ApiError.forbidden('You do not have access to this request');
  }
  return request;
}

export async function updateStatus(id: string, user: AuthUser, status: CollectionRequestStatus) {
  const request = await prisma.collectionRequest.findUnique({ where: { id } });
  if (!request) throw ApiError.notFound('Collection request not found');

  if (user.role !== 'ADMIN') {
    if (status === 'ACCEPTED' || status === 'ON_THE_WAY') {
      if (request.buyerId !== user.id) throw ApiError.forbidden('Only the buyer can accept or dispatch');
    }
    if (status === 'COLLECTED') {
      if (request.buyerId !== user.id) throw ApiError.forbidden('Only the buyer can mark as collected');
    }
    if (status === 'CANCELLED') {
      if (request.farmerId !== user.id && request.buyerId !== user.id) {
        throw ApiError.forbidden('Only the farmer or buyer can cancel');
      }
    }
  }

  const updated = await prisma.collectionRequest.update({
    where: { id },
    data: { status },
    include: {
      farmer: { select: { id: true, name: true, phone: true } },
      buyer: { select: { id: true, name: true, phone: true } },
    },
  });

  const statusMessages: Record<string, { title: string; body: string; notifyUser: string }> = {
    ACCEPTED: {
      title: 'Collection request accepted',
      body: `${updated.buyer.name} has accepted your request for ${updated.estimatedKg} KG.`,
      notifyUser: updated.farmerId,
    },
    ON_THE_WAY: {
      title: 'Buyer on the way',
      body: `${updated.buyer.name} is on the way to collect ${updated.estimatedKg} KG.`,
      notifyUser: updated.farmerId,
    },
    COLLECTED: {
      title: 'Tea collected',
      body: `${updated.buyer.name} has collected ${updated.estimatedKg} KG. A collection record has been created.`,
      notifyUser: updated.farmerId,
    },
    CANCELLED: {
      title: 'Collection request cancelled',
      body: `Collection request for ${updated.estimatedKg} KG has been cancelled.`,
      notifyUser: user.id === updated.farmerId ? updated.buyerId : updated.farmerId,
    },
  };

  const msg = statusMessages[status];
  if (msg) {
    await notify(msg.notifyUser, msg.title, msg.body, 'COLLECTION_REQUEST');
  }

  if (status === 'COLLECTED') {
    const existingCollection = await prisma.teaCollection.findFirst({
      where: {
        farmerId: request.farmerId,
        buyerId: request.buyerId,
        collectionDate: {
          gte: new Date(new Date(request.requestedDate).setHours(0, 0, 0, 0)),
          lte: new Date(new Date(request.requestedDate).setHours(23, 59, 59, 999)),
        },
      },
    });

    if (!existingCollection) {
      await prisma.teaCollection.create({
        data: {
          farmerId: request.farmerId,
          buyerId: request.buyerId,
          weightKg: request.estimatedKg,
          pricePerKg: 0,
          grossAmount: 0,
          collectionDate: request.requestedDate,
          notes: `Auto-created from collection request ${request.id}`,
        },
      });
    }
  }

  return updated;
}

export async function cancel(id: string, user: AuthUser) {
  return updateStatus(id, user, 'CANCELLED' as CollectionRequestStatus);
}
