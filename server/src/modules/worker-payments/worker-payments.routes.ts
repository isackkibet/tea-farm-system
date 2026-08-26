import { Router } from 'express';
import { authenticate } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { createPaymentSchema } from './worker-payments.schemas.js';
import * as controller from './worker-payments.controller.js';

const router = Router();
router.use(authenticate);

router.get('/', controller.list);
router.post('/', validate(createPaymentSchema), controller.create);
router.get('/summary', controller.getWorkerSummary);
router.delete('/:id', controller.remove);

export default router;
