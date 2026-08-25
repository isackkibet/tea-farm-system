import { Router } from 'express';
import { authenticate } from '../../middleware/auth.js';
import * as farmReportsController from './farm-reports.controller.js';

const router = Router();

router.get('/production', authenticate, farmReportsController.production);
router.get('/attendance', authenticate, farmReportsController.attendance);
router.get('/workers', authenticate, farmReportsController.workers);
router.get('/expenses', authenticate, farmReportsController.expenses);
router.get('/full', authenticate, farmReportsController.fullReport);

export default router;
