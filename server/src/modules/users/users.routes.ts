import { Router } from 'express';
import { z } from 'zod';
import bcrypt from 'bcryptjs';
import type { Role } from '../../generated/prisma/client.js';
import { prisma } from '../../lib/prisma.js';
import { ApiError } from '../../lib/api-error.js';
import { authenticate, requireRole } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';

const router = Router();

const updateMeSchema = z.object({
  name: z.string().min(2).max(120).optional(),
  phone: z
    .string()
    .regex(/^(?:\+?254|0)(?:7|1)\d{8}$/, 'Must be a valid Kenyan phone number')
    .optional(),
});

router.get('/me', authenticate, async (req, res, next) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user!.id },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        role: true,
        status: true,
        createdAt: true,
      },
    });
    if (!user) throw ApiError.notFound('User not found');
    res.json({ user });
  } catch (err) {
    next(err);
  }
});

router.patch('/me', authenticate, validate(updateMeSchema), async (req, res, next) => {
  try {
    const user = await prisma.user.update({
      where: { id: req.user!.id },
      data: req.body,
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        role: true,
        status: true,
        updatedAt: true,
      },
    });
    res.json({ user });
  } catch (err) {
    next(err);
  }
});

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: z.string().min(8, 'New password must be at least 8 characters').max(72),
});

router.patch('/me/password', authenticate, validate(changePasswordSchema), async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const user = await prisma.user.findUnique({ where: { id: req.user!.id } });
    if (!user) throw ApiError.notFound('User not found');

    const valid = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!valid) throw ApiError.badRequest('Current password is incorrect');

    const passwordHash = await bcrypt.hash(newPassword, 10);
    await prisma.user.update({
      where: { id: user.id },
      data: { passwordHash },
    });

    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

router.get('/', authenticate, requireRole('ADMIN'), async (req, res, next) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Number(req.query.limit) || 20);
    const role = req.query.role as Role | undefined;

    const where = role ? { role } : {};
    const [users, total] = await Promise.all([
      prisma.user.findMany({
        where,
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
          role: true,
          status: true,
          createdAt: true,
        },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.user.count({ where }),
    ]);

    res.json({ users, pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
  } catch (err) {
    next(err);
  }
});

router.patch('/:id/status', authenticate, requireRole('ADMIN'), async (req, res, next) => {
  try {
    const { status } = req.body as { status: 'ACTIVE' | 'SUSPENDED' };
    if (!['ACTIVE', 'SUSPENDED'].includes(status)) {
      throw new Error('Invalid status');
    }
    const user = await prisma.user.update({
      where: { id: String(req.params.id) },
      data: { status },
      select: { id: true, name: true, email: true, phone: true, role: true, status: true, createdAt: true },
    });
    await prisma.auditLog.create({
      data: {
        userId: req.user!.id,
        action: `USER_${status}`,
        entity: 'users',
        entityId: user.id,
        metadata: { targetUser: user.email },
      },
    });
    res.json({ user });
  } catch (err) {
    next(err);
  }
});

export default router;
