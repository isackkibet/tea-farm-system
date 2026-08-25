import { Router } from 'express';
import { authenticate } from '../../middleware/auth.js';
import { prisma } from '../../lib/prisma.js';

const router = Router();

router.get('/me/wallet', authenticate, async (req, res, next) => {
  try {
    const entries = await prisma.walletLedger.findMany({
      where: { userId: req.user!.id },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
    res.json({ entries });
  } catch (err) {
    next(err);
  }
});

export default router;
