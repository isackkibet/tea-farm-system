import { prisma } from '../../lib/prisma.js';
import { ApiError } from '../../lib/api-error.js';

export async function rateUser(fromUserId: string, toUserId: string, rating: number, comment?: string, jobId?: string, collectionId?: string) {
  if (fromUserId === toUserId) throw ApiError.badRequest('Cannot rate yourself');

  const existing = await prisma.rating.findUnique({
    where: {
      fromUserId_toUserId_collectionId: {
        fromUserId,
        toUserId,
        collectionId: collectionId ?? '',
      },
    },
  });
  if (existing) throw ApiError.conflict('You have already rated this user for this collection');

  const result = await prisma.rating.create({
    data: {
      fromUserId,
      toUserId,
      rating,
      comment,
      jobId,
      collectionId,
    },
  });

  const avgResult = await prisma.rating.aggregate({
    where: { toUserId },
    _avg: { rating: true },
  });
  const avgRating = avgResult._avg.rating ?? 0;

  await prisma.pluckerProfile.updateMany({
    where: { userId: toUserId },
    data: { rating: avgRating },
  });

  return result;
}

export async function listRatings(userId?: string, page = 1, limit = 20) {
  const where = userId ? { toUserId: userId } : {};
  const [items, total] = await Promise.all([
    prisma.rating.findMany({
      where,
      include: {
        fromUser: { select: { id: true, name: true } },
        toUser: { select: { id: true, name: true } },
      },
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.rating.count({ where }),
  ]);

  return {
    items,
    pagination: { page, limit, total, pages: Math.ceil(total / limit) },
  };
}
