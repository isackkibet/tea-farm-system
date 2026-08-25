import { Request, Response } from 'express';
import * as farmAiService from './farm-ai.service.js';

export async function chat(req: Request, res: Response) {
  try {
    const userId = (req as any).user?.id ?? (req as any).userId;
    const { farmId, message } = req.body;

    if (!farmId || !message) {
      return res.status(400).json({ error: 'farmId and message are required' });
    }

    const result = await farmAiService.chat(userId, farmId, message);
    return res.json(result);
  } catch (error: any) {
    if (error?.message?.includes('not found') || error?.message?.includes('access')) {
      return res.status(403).json({ error: error.message });
    }
    console.error('Farm AI chat error:', error);
    return res.status(500).json({ error: 'Failed to process chat message' });
  }
}
