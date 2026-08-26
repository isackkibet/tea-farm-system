import type { Request, Response, NextFunction } from 'express';
import * as service from './factories.service.js';

export async function create(req: Request, res: Response, next: NextFunction) {
  try {
    res.status(201).json({ factory: await service.create(req.user!.id, req.body) });
  } catch (err) { next(err); }
}

export async function list(req: Request, res: Response, next: NextFunction) {
  try {
    const { farmId } = req.query as { farmId?: string };
    res.json({ factories: await service.list(req.user!.id, farmId) });
  } catch (err) { next(err); }
}

export async function getOne(req: Request, res: Response, next: NextFunction) {
  try {
    res.json({ factory: await service.getOne(String(req.params.id), req.user!.id) });
  } catch (err) { next(err); }
}

export async function update(req: Request, res: Response, next: NextFunction) {
  try {
    res.json({ factory: await service.update(String(req.params.id), req.user!.id, req.body) });
  } catch (err) { next(err); }
}

export async function remove(req: Request, res: Response, next: NextFunction) {
  try {
    res.json(await service.remove(String(req.params.id), req.user!.id));
  } catch (err) { next(err); }
}
