import type { Request, Response, NextFunction } from 'express';
import * as service from './expenses.service.js';

export async function create(req: Request, res: Response, next: NextFunction) {
  try {
    const expense = await service.create(req.user!.id, req.body);
    res.status(201).json({ expense });
  } catch (err) {
    next(err);
  }
}

export async function list(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await service.list(req.user!.id, res.locals.validated!.query as never);
    res.json(result);
  } catch (err) {
    next(err);
  }
}

export async function remove(req: Request, res: Response, next: NextFunction) {
  try {
    await service.remove(req.user!.id, String(req.params.id));
    res.json({ deleted: true });
  } catch (err) {
    next(err);
  }
}
