import { Router } from 'express';
import { authenticate, requireRole } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { listPluckersSchema, pluckerProfileSchema, scheduleSchema } from './pluckers.schemas.js';
import * as controller from './pluckers.controller.js';

const router = Router();

router.get('/', validate(listPluckersSchema, 'query'), controller.listPluckers);
router.get('/:id', controller.getPlucker);

const pluckerRouter = Router();
pluckerRouter.use(authenticate, requireRole('PLUCKER'));
pluckerRouter.get('/me/profile', controller.getMyProfile);
pluckerRouter.patch('/me/profile', validate(pluckerProfileSchema), controller.upsertMyProfile);
pluckerRouter.get('/me/schedule', controller.getMySchedule);
pluckerRouter.post('/me/schedule', validate(scheduleSchema), controller.addScheduleSlot);
pluckerRouter.delete('/me/schedule/:slotId', controller.removeScheduleSlot);

router.use(pluckerRouter);

export default router;
