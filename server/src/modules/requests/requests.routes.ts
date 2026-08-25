import { Router } from 'express';
import { authenticate, requireRole } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { createRequestSchema, listRequestsSchema, updateRequestStatusSchema } from './requests.schemas.js';
import * as controller from './requests.controller.js';

const router = Router();

router.use(authenticate);

router.get('/', validate(listRequestsSchema, 'query'), controller.list);
router.get('/:id', controller.getOne);

router.post('/', requireRole('FARMER'), validate(createRequestSchema), controller.create);
router.patch('/:id/status', validate(updateRequestStatusSchema), controller.updateStatus);
router.patch('/:id/cancel', controller.cancel);

export default router;
