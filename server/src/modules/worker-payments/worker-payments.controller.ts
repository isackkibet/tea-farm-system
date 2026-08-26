import type { Request, Response, NextFunction } from 'express';
import * as service from './worker-payments.service.js';

export async function create(req: Request, res: Response, next: NextFunction) {
  try {
    res.status(201).json({ payment: await service.create(req.user!.id, req.body) });
  } catch (err) { next(err); }
}

export async function list(req: Request, res: Response, next: NextFunction) {
  try {
    const { farmId, workerId, from, to } = req.query as any;
    res.json(await service.list(req.user!.id, {
      farmId, workerId,
      from: from ? new Date(from) : undefined,
      to: to ? new Date(to) : undefined,
    }));
  } catch (err) { next(err); }
}

export async function getWorkerSummary(req: Request, res: Response, next: NextFunction) {
  try {
    const { farmId } = req.query as { farmId: string };
    res.json({ workers: await service.getWorkerSummary(req.user!.id, farmId) });
  } catch (err) { next(err); }
}

export async function remove(req: Request, res: Response, next: NextFunction) {
  try {
    res.json(await service.remove(String(req.params.id), req.user!.id));
  } catch (err) { next(err); }
}
