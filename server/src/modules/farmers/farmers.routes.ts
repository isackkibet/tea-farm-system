import { Router } from 'express';
import { authenticate, requireRole } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import {
  listFarmersSchema,
  updateFarmerProfileSchema,
  verificationSchema,
} from './farmers.schemas.js';
import * as controller from './farmers.controller.js';

const router = Router();

router.use(authenticate);

router.get('/', validate(listFarmersSchema, 'query'), controller.list);

router.get('/me/profile', requireRole('FARMER'), controller.myProfile);
router.patch(
  '/me/profile',
  requireRole('FARMER'),
  validate(updateFarmerProfileSchema),
  controller.updateMyProfile,
);

router.get('/:id', controller.getOne);
router.patch(
  '/:id/verification',
  requireRole('ADMIN'),
  validate(verificationSchema),
  controller.setVerification,
);

export default router;
