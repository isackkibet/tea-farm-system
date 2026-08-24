import { Router } from 'express';
import { authenticate } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { rangeSchema } from './reports.schemas.js';
import * as controller from './reports.controller.js';

const router = Router();

router.use(authenticate);

router.get('/range', validate(rangeSchema, 'query'), controller.range);

export default router;
