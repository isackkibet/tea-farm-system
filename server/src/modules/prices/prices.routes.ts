import { Router } from 'express';
import { authenticate, requireRole } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { setPriceSchema } from './prices.schemas.js';
import * as controller from './prices.controller.js';

const router = Router();

router.use(authenticate, requireRole('BUYER', 'ADMIN'));

router.get('/me', controller.listMyPrices);
router.post('/', validate(setPriceSchema), controller.setMyPrice);

export default router;
