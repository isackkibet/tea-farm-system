import type { Request, Response, NextFunction } from 'express';
import * as service from './prices.service.js';

export async function setMyPrice(req: Request, res: Response, next: NextFunction) {
  try {
    res.status(201).json({ price: await service.setMyPrice(req.user!.id, req.body) });
  } catch (err) {
    next(err);
  }
}

export async function listMyPrices(req: Request, res: Response, next: NextFunction) {
  try {
    res.json(await service.listMyPrices(req.user!.id));
  } catch (err) {
    next(err);
  }
}
