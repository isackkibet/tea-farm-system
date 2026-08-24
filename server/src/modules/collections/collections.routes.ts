import { Router } from 'express';
import { authenticate, requireRole } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import {
  createCollectionSchema,
  listCollectionsSchema,
  updateCollectionSchema,
} from './collections.schemas.js';
import * as controller from './collections.controller.js';

const router = Router();

router.use(authenticate);

router.get('/', validate(listCollectionsSchema, 'query'), controller.list);

router.post(
  ['/',''],
  requireRole('BUYER', 'ADMIN'),
  validate(createCollectionSchema),
  controller.create,
);

router.get('/:id', controller.getOne);
router.patch('/:id', requireRole('BUYER', 'ADMIN'), validate(updateCollectionSchema), controller.update);
router.delete('/:id', requireRole('BUYER', 'ADMIN'), controller.cancel);

export default router;
