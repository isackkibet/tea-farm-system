import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../../lib/prisma.js';
import { authenticate } from '../../middleware/auth.js';
import * as notificationsService from './notifications.service.js';

const router = Router();

router.get('/', authenticate, async (req, res, next) => {
  try {
    const [notifications, unreadCount] = await Promise.all([
      prisma.notification.findMany({
        where: { userId: req.user!.id },
        orderBy: { createdAt: 'desc' },
        take: 50,
      }),
      prisma.notification.count({ where: { userId: req.user!.id, read: false } }),
    ]);
    res.json({ notifications, unreadCount });
  } catch (err) {
    next(err);
  }
});

router.get('/preferences', authenticate, async (req, res, next) => {
  try {
    const prefs = await notificationsService.getMyPreferences(req.user!.id);
    const deliveries = await notificationsService.getDeliveries(req.user!.id);
    res.json({ prefs, deliveries });
  } catch (err) {
    next(err);
  }
});

const prefsSchema = z.object({
  inAppEnabled: z.boolean().optional(),
  emailEnabled: z.boolean().optional(),
  smsEnabled: z.boolean().optional(),
  pushEnabled: z.boolean().optional(),
  quietStartHour: z.number().int().min(0).max(23).nullable().optional(),
  quietEndHour: z.number().int().min(0).max(23).nullable().optional(),
});

router.put('/preferences', authenticate, async (req, res, next) => {
  try {
    const parsed = prefsSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Invalid preferences', details: parsed.error.flatten().fieldErrors });
    }
    const prefs = await notificationsService.updatePreferences(req.user!.id, parsed.data);
    return res.json({ prefs });
  } catch (err) {
    return next(err);
  }
});

router.patch('/:id/read', authenticate, async (req, res, next) => {
  try {
    const result = await prisma.notification.updateMany({
      where: { id: String(req.params.id), userId: req.user!.id },
      data: { read: true },
    });
    res.json({ updated: result.count });
  } catch (err) {
    next(err);
  }
});

router.patch('/mark-all-read', authenticate, async (req, res, next) => {
  try {
    const result = await prisma.notification.updateMany({
      where: { userId: req.user!.id, read: false },
      data: { read: true },
    });
    res.json({ updated: result.count });
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', authenticate, async (req, res, next) => {
  try {
    const result = await prisma.notification.deleteMany({
      where: { id: String(req.params.id), userId: req.user!.id },
    });
    res.json({ deleted: result.count });
  } catch (err) {
    next(err);
  }
});

export default router;
