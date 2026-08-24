import { Router } from 'express';
import { authenticate, requireRole } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import {
  availableQuerySchema,
  createAvailabilitySchema,
  updateAvailabilitySchema,
} from './tea.schemas.js';
import * as controller from './tea.controller.js';

const router = Router();

router.use(authenticate);

router.get(
  '/available',
  requireRole('BUYER', 'ADMIN'),
  validate(availableQuerySchema, 'query'),
  controller.available,
);

router.post(
  ['/',''],
  requireRole('FARMER'),
  validate(createAvailabilitySchema),
  controller.create,
);
router.get('/me', requireRole('FARMER'), controller.listMine);
router.patch('/:id', requireRole('FARMER'), validate(updateAvailabilitySchema), controller.updateOwn);
router.delete('/:id', requireRole('FARMER'), controller.remove);

export default router;
