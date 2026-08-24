import type { Request, Response, NextFunction } from 'express';
import * as service from './farms.service.js';

export async function list(req: Request, res: Response, next: NextFunction) {
  try {
    res.json({ farms: await service.listMyFarms(req.user!.id) });
  } catch (err) {
    next(err);
  }
}

export async function create(req: Request, res: Response, next: NextFunction) {
  try {
    res.status(201).json({ farm: await service.createFarm(req.user!.id, req.body) });
  } catch (err) {
    next(err);
  }
}

export async function update(req: Request, res: Response, next: NextFunction) {
  try {
    res.json({ farm: await service.updateFarm(req.user!.id, String(req.params.id), req.body) });
  } catch (err) {
    next(err);
  }
}

export async function remove(req: Request, res: Response, next: NextFunction) {
  try {
    await service.deleteFarm(req.user!.id, String(req.params.id));
    res.json({ deleted: true });
  } catch (err) {
    next(err);
  }
}
