import { Router } from 'express';
import { authenticate } from '../../middleware/auth.js';
import { requireRole } from '../../middleware/auth.js';
import * as controller from './farm-analytics.controller.js';

const router = Router();

router.use(authenticate);
router.use(requireRole('FARMER', 'ADMIN', 'MANAGER'));

router.get('/dashboard', controller.dashboard);
router.get('/fields', controller.fieldComparison);
router.get('/workers', controller.workerRankings);

export default router;
