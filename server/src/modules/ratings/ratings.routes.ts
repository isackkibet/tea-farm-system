import { Router } from 'express';
import { authenticate } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { rateUserSchema } from './ratings.schemas.js';
import * as controller from './ratings.controller.js';

const router = Router();

router.use(authenticate);
router.post('/', validate(rateUserSchema), controller.rateUser);
router.get('/', controller.listRatings);

export default router;
