import type { Response } from 'express';
import { prisma } from './prisma.js';

export interface RealtimeEvent {
  type: string;
  userId: string;
  payload: Record<string, unknown>;
}

type Client = {
  userId: string;
  res: Response;
};

const clients = new Set<Client>();

export function addClient(userId: string, res: Response): () => void {
  const client: Client = { userId, res };
  clients.add(client);
  return () => {
    clients.delete(client);
  };
}

export function publish(event: RealtimeEvent): void {
  const data = `event: ${event.type}\ndata: ${JSON.stringify(event.payload)}\n\n`;
  for (const client of clients) {
    if (client.userId !== event.userId) continue;
    try {
      client.res.write(data);
    } catch {
      clients.delete(client);
    }
  }
}

export function connectedCount(): number {
  return clients.size;
}

export async function publishFarmUpdate(farmId: string, type: string, payload: Record<string, unknown>): Promise<void> {
  try {
    const [farm, managers] = await Promise.all([
      prisma.farm.findUnique({ where: { id: farmId }, select: { farmerId: true } }),
      prisma.farmManager.findMany({ where: { farmId, status: 'ACTIVE' }, select: { userId: true } }),
    ]);
    if (!farm) return;

    const recipients = new Set<string>([farm.farmerId, ...managers.map((m) => m.userId)]);
    for (const userId of recipients) {
      publish({ type: `farm:${type}`, userId, payload: { farmId, ...payload } });
    }
  } catch (err) {
    console.error('[event-bus] publishFarmUpdate error:', err);
  }
}
