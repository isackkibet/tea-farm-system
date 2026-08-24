import type { Request, Response, NextFunction } from 'express';
import * as service from './tea.service.js';

export async function create(req: Request, res: Response, next: NextFunction) {
  try {
    res.status(201).json({ availability: await service.create(req.user!.id, req.body) });
  } catch (err) {
    next(err);
  }
}

export async function listMine(req: Request, res: Response, next: NextFunction) {
  try {
    res.json({ availability: await service.listMine(req.user!.id) });
  } catch (err) {
    next(err);
  }
}

export async function updateOwn(req: Request, res: Response, next: NextFunction) {
  try {
    res.json({
      availability: await service.updateOwn(req.user!.id, String(req.params.id), req.body),
    });
  } catch (err) {
    next(err);
  }
}

export async function remove(req: Request, res: Response, next: NextFunction) {
  try {
    await service.deleteOwn(req.user!.id, String(req.params.id));
    res.json({ deleted: true });
  } catch (err) {
    next(err);
  }
}

export async function available(req: Request, res: Response, next: NextFunction) {
  try {
    res.json(await service.listAvailable(req.user!, res.locals.validated!.query as never));
  } catch (err) {
    next(err);
  }
}
