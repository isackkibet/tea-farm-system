import { prisma } from '../../lib/prisma.js';
import type { SetPriceInput } from './prices.schemas.js';

export async function setMyPrice(buyerId: string, input: SetPriceInput) {
  return prisma.teaPrice.create({
    data: {
      buyerId,
      pricePerKg: input.pricePerKg,
      effectiveDate: new Date(),
    },
  });
}

export async function listMyPrices(buyerId: string) {
  const [prices, current] = await Promise.all([
    prisma.teaPrice.findMany({
      where: { buyerId },
      orderBy: { effectiveDate: 'desc' },
      take: 30,
    }),
    prisma.teaPrice.findFirst({
      where: { buyerId, OR: [{ buyerId }, { buyerId: null }] },
      orderBy: { effectiveDate: 'desc' },
    }),
  ]);
  return { current, prices };
}
