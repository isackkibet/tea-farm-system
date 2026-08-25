import type { Request, Response, NextFunction } from 'express';
import * as service from './ratings.service.js';

export async function rateUser(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await service.rateUser(
      req.user!.id,
      req.body.toUserId,
      req.body.rating,
      req.body.comment,
      req.body.jobId,
      req.body.collectionId,
    );
    res.status(201).json({ rating: result });
  } catch (err) {
    next(err);
  }
}

export async function listRatings(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await service.listRatings(
      req.query.userId as string | undefined,
      Number(req.query.page) || 1,
      Number(req.query.limit) || 20,
    );
    res.json(result);
  } catch (err) {
    next(err);
  }
}
