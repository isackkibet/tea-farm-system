import { Router } from 'express';
import * as weatherController from './weather.controller.js';

const router = Router();

router.get('/forecast', weatherController.forecast);
router.get('/today', weatherController.today);
router.get('/historical', weatherController.historical);

export default router;
