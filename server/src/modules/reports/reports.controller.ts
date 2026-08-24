import type { Request, Response, NextFunction } from 'express';
import * as service from './reports.service.js';

export async function range(req: Request, res: Response, next: NextFunction) {
  try {
    const { from, to } = res.locals.validated!.query as { from?: Date; to?: Date };
    const effectiveTo = from && !to ? new Date() : to;
    const [summary, pendingKes] = await Promise.all([
      service.rangeSummary(req.user!, from, effectiveTo),
      service.pendingPaymentsTotal(req.user!),
    ]);
    res.json({ ...summary, pendingKes });
  } catch (err) {
    next(err);
  }
}
