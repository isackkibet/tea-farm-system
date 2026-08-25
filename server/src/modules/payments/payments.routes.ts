import { Router } from 'express';
import { authenticate, requireRole } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { listPaymentsSchema, payFarmerSchema, stkPushSchema } from './payments.schemas.js';
import * as controller from './payments.controller.js';

const router = Router();

router.post('/webhook', controller.webhook);

router.use(authenticate);

router.post(['/stk', ''], validate(stkPushSchema), controller.stkPush);
router.post('/farmer', requireRole('BUYER', 'ADMIN'), validate(payFarmerSchema), controller.payFarmer);
router.get('/', validate(listPaymentsSchema, 'query'), controller.listPayments);
router.get('/:id', controller.getPayment);
router.get('/:id/verify', controller.verifyPayment);
router.get('/:id/receipt', controller.getReceipt);
router.post('/:id/retry', controller.retryPayment);

export default router;
