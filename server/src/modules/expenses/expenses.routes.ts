import { Router } from 'express';
import { authenticate } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { createExpenseSchema, listExpensesSchema } from './expenses.schemas.js';
import * as controller from './expenses.controller.js';

const router = Router();

router.use(authenticate);

router.post('/', validate(createExpenseSchema), controller.create);
router.get('/', validate(listExpensesSchema, 'query'), controller.list);
router.delete('/:id', controller.remove);

export default router;
