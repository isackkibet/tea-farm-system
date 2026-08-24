import type { Request, Response, NextFunction } from 'express';
import * as service from './collections.service.js';

export async function create(req: Request, res: Response, next: NextFunction) {
  try {
    res.status(201).json({ collection: await service.create(req.user!.id, req.body) });
  } catch (err) {
    next(err);
  }
}

export async function list(req: Request, res: Response, next: NextFunction) {
  try {
    res.json(await service.list(req.user!, res.locals.validated!.query as never));
  } catch (err) {
    next(err);
  }
}

export async function getOne(req: Request, res: Response, next: NextFunction) {
  try {
    res.json({ collection: await service.getOne(String(req.params.id), req.user!) });
  } catch (err) {
    next(err);
  }
}

export async function update(req: Request, res: Response, next: NextFunction) {
  try {
    res.json({ collection: await service.update(String(req.params.id), req.user!, req.body) });
  } catch (err) {
    next(err);
  }
}

export async function cancel(req: Request, res: Response, next: NextFunction) {
  try {
    res.json({ collection: await service.cancel(String(req.params.id), req.user!) });
  } catch (err) {
    next(err);
  }
}
