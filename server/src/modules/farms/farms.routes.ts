import { Router } from 'express';
import { authenticate, requireRole } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { createFarmSchema, updateFarmSchema } from './farms.schemas.js';
import * as controller from './farms.controller.js';

const router = Router();

router.use(authenticate, requireRole('FARMER'));

router.get('/', controller.list);
router.post('/', validate(createFarmSchema), controller.create);
router.patch('/:id', validate(updateFarmSchema), controller.update);
router.delete('/:id', controller.remove);

export default router;
