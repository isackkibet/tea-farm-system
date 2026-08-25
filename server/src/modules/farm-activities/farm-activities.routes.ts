import { Router } from 'express';
import { authenticate, requireRole } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { createActivitySchema, updateActivitySchema } from './farm-activities.schemas.js';
import * as controller from './farm-activities.controller.js';

const router = Router();

router.use(authenticate);
router.use(requireRole('FARMER', 'ADMIN', 'MANAGER'));

router.get('/summary', controller.summary);
router.get('/', controller.list);
router.get('/:id', controller.getOne);
router.post('/', validate(createActivitySchema), controller.create);
router.patch('/:id', validate(updateActivitySchema), controller.update);
router.delete('/:id', controller.remove);

export default router;
