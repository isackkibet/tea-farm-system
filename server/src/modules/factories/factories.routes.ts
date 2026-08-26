import { Router } from 'express';
import { authenticate } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { createFactorySchema, updateFactorySchema } from './factories.schemas.js';
import * as controller from './factories.controller.js';

const router = Router();
router.use(authenticate);

router.get('/', controller.list);
router.post('/', validate(createFactorySchema), controller.create);
router.get('/:id', controller.getOne);
router.patch('/:id', validate(updateFactorySchema), controller.update);
router.delete('/:id', controller.remove);

export default router;
