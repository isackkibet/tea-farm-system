import { Router } from 'express';
import { authenticate } from '../../middleware/auth.js';
import * as farmAiController from './farm-ai.controller.js';

const router = Router();

router.post('/chat', authenticate, farmAiController.chat);

export default router;
