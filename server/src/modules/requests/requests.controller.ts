import type { Request, Response, NextFunction } from 'express';
import * as service from './requests.service.js';

export async function create(req: Request, res: Response, next: NextFunction) {
  try {
    const request = await service.create(req.user!.id, req.body);
    res.status(201).json({ request });
  } catch (err) {
    next(err);
  }
}

export async function list(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await service.list(req.user!, res.locals.validated!.query as never);
    res.json(result);
  } catch (err) {
    next(err);
  }
}

export async function getOne(req: Request, res: Response, next: NextFunction) {
  try {
    const request = await service.getOne(String(req.params.id), req.user!);
    res.json({ request });
  } catch (err) {
    next(err);
  }
}

export async function updateStatus(req: Request, res: Response, next: NextFunction) {
  try {
    const request = await service.updateStatus(String(req.params.id), req.user!, req.body.status);
    res.json({ request });
  } catch (err) {
    next(err);
  }
}

export async function cancel(req: Request, res: Response, next: NextFunction) {
  try {
    const request = await service.cancel(String(req.params.id), req.user!);
    res.json({ request });
  } catch (err) {
    next(err);
  }
}
