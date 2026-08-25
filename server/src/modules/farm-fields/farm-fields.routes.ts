import { Router } from 'express';
import { authenticate, requireRole } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { createFieldSchema, updateFieldSchema } from './farm-fields.schemas.js';
import * as controller from './farm-fields.controller.js';

const router = Router();

router.use(authenticate);
router.use(requireRole('FARMER', 'ADMIN', 'MANAGER'));

router.get('/', controller.list);
router.get('/stats', controller.stats);
router.get('/:id', controller.getOne);
router.post('/', validate(createFieldSchema), controller.create);
router.patch('/:id', validate(updateFieldSchema), controller.update);
router.delete('/:id', controller.remove);

export default router;
