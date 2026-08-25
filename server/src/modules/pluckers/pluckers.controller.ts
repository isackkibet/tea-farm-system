import type { Request, Response, NextFunction } from 'express';
import * as service from './pluckers.service.js';

export async function getMyProfile(req: Request, res: Response, next: NextFunction) {
  try {
    const profile = await service.getMyProfile(req.user!.id);
    res.json({ profile });
  } catch (err) {
    next(err);
  }
}

export async function upsertMyProfile(req: Request, res: Response, next: NextFunction) {
  try {
    const profile = await service.upsertMyProfile(req.user!.id, req.body);
    res.json({ profile });
  } catch (err) {
    next(err);
  }
}

export async function getMySchedule(req: Request, res: Response, next: NextFunction) {
  try {
    const schedule = await service.getMySchedule(req.user!.id);
    res.json({ schedule });
  } catch (err) {
    next(err);
  }
}

export async function addScheduleSlot(req: Request, res: Response, next: NextFunction) {
  try {
    const slot = await service.addScheduleSlot(req.user!.id, req.body);
    res.status(201).json({ slot });
  } catch (err) {
    next(err);
  }
}

export async function removeScheduleSlot(req: Request, res: Response, next: NextFunction) {
  try {
    await service.removeScheduleSlot(req.user!.id, String(req.params.slotId));
    res.json({ deleted: true });
  } catch (err) {
    next(err);
  }
}

export async function listPluckers(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await service.listPluckers(res.locals.validated!.query as never);
    res.json(result);
  } catch (err) {
    next(err);
  }
}

export async function getPlucker(req: Request, res: Response, next: NextFunction) {
  try {
    const plucker = await service.getPlucker(String(req.params.id));
    res.json({ plucker });
  } catch (err) {
    next(err);
  }
}
