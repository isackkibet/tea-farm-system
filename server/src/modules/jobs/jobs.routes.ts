import { Router } from 'express';
import { authenticate, requireRole } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { applicationSchema, createJobSchema, decideApplicationSchema, listJobsSchema } from './jobs.schemas.js';
import * as controller from './jobs.controller.js';

const router = Router();

router.use(authenticate);

router.get('/', validate(listJobsSchema, 'query'), controller.listJobs);
router.get('/my-applications', requireRole('PLUCKER'), controller.myApplications);
router.get('/:id', controller.getJob);

router.post('/', requireRole('FARMER', 'ADMIN'), validate(createJobSchema), controller.createJob);
router.patch('/:id/status', requireRole('FARMER', 'ADMIN'), controller.updateJobStatus);
router.patch('/:id/complete', requireRole('FARMER', 'ADMIN'), controller.completeJob);
router.post('/:id/apply', requireRole('PLUCKER'), validate(applicationSchema), controller.applyToJob);
router.patch('/:id/applications/:appId', requireRole('FARMER', 'ADMIN'), validate(decideApplicationSchema), controller.decideApplication);

export default router;
