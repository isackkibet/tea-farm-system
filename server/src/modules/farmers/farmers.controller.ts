import type { Request, Response, NextFunction } from 'express';
import * as service from './farmers.service.js';

export async function myProfile(req: Request, res: Response, next: NextFunction) {
  try {
    res.json(await service.getMyProfile(req.user!.id));
  } catch (err) {
    next(err);
  }
}

export async function updateMyProfile(req: Request, res: Response, next: NextFunction) {
  try {
    res.json({ profile: await service.updateMyProfile(req.user!.id, req.body) });
  } catch (err) {
    next(err);
  }
}

export async function list(req: Request, res: Response, next: NextFunction) {
  try {
    res.json(await service.listFarmers(req.user!, res.locals.validated!.query as never));
  } catch (err) {
    next(err);
  }
}

export async function getOne(req: Request, res: Response, next: NextFunction) {
  try {
    res.json({ farmer: await service.getFarmer(String(req.params.id)) });
  } catch (err) {
    next(err);
  }
}

export async function setVerification(req: Request, res: Response, next: NextFunction) {
  try {
    res.json({
      profile: await service.setVerification(req.user!, String(req.params.id), req.body),
    });
  } catch (err) {
    next(err);
  }
}
