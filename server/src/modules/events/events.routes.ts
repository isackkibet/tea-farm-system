import { Router, type Request, type Response } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../../config/env.js';
import { prisma } from '../../lib/prisma.js';
import { addClient, connectedCount } from '../../lib/event-bus.js';
import { authenticate } from '../../middleware/auth.js';

const router = Router();

router.get('/', async (req: Request, res: Response) => {
  const header = req.headers.authorization;
  const token = header?.startsWith('Bearer ')
    ? header.slice(7)
    : (req.query.token as string | undefined);

  let userId: string;
  try {
    if (!token) throw new Error('missing');
    const payload = jwt.verify(token, env.JWT_SECRET) as { sub: string };
    const user = await prisma.user.findUnique({
      where: { id: payload.sub },
      select: { id: true, status: true },
    });
    if (!user || user.status === 'SUSPENDED') throw new Error('unauthorized');
    userId = user.id;
  } catch {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }

  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache, no-transform',
    Connection: 'keep-alive',
    'X-Accel-Buffering': 'no',
  });
  res.write(`event: connected\ndata: {"userId":"${userId}"}\n\n`);

  const removeClient = addClient(userId, res);

  const heartbeat = setInterval(() => {
    try {
      res.write(': heartbeat\n\n');
    } catch {
      // connection dead; cleanup happens on close
    }
  }, 25000);

  req.on('close', () => {
    clearInterval(heartbeat);
    removeClient();
  });
});

router.get('/status', authenticate, (_req, res) => {
  res.json({ connectedClients: connectedCount() });
});

export default router;
