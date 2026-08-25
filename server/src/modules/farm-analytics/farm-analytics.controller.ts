import type { Request, Response } from 'express';
import * as service from './farm-analytics.service.js';

export async function dashboard(req: Request, res: Response) {
  const farmId = req.query.farmId as string;
  if (!farmId) { res.status(400).json({ error: 'farmId is required' }); return; }
  const result = await service.getDashboard(
    req.user!.id, farmId,
    req.query.from as string | undefined,
    req.query.to as string | undefined,
  );
  res.json(result);
}

export async function fieldComparison(req: Request, res: Response) {
  const farmId = req.query.farmId as string;
  if (!farmId) { res.status(400).json({ error: 'farmId is required' }); return; }
  const result = await service.getFieldComparison(
    req.user!.id, farmId,
    req.query.from as string | undefined,
    req.query.to as string | undefined,
  );
  res.json(result);
}

export async function workerRankings(req: Request, res: Response) {
  const farmId = req.query.farmId as string;
  if (!farmId) { res.status(400).json({ error: 'farmId is required' }); return; }
  const result = await service.getWorkerRankings(
    req.user!.id, farmId,
    req.query.from as string | undefined,
    req.query.to as string | undefined,
  );
  res.json(result);
}
