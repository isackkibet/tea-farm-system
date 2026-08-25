import type { Response } from 'express';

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
