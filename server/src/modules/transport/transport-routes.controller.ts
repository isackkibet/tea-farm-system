import type { Request, Response, NextFunction } from 'express';
import * as routesService from './transport-routes.service.js';

export async function createRoute(req: Request, res: Response, next: NextFunction) {
  try {
    res.status(201).json({ route: await routesService.createRoute(req.user!.id, req.body) });
  } catch (err) { next(err); }
}

export async function listRoutes(req: Request, res: Response, next: NextFunction) {
  try {
    res.json({ routes: await routesService.listRoutes(req.user!.id) });
  } catch (err) { next(err); }
}

export async function getRoute(req: Request, res: Response, next: NextFunction) {
  try {
    res.json({ route: await routesService.getRoute(String(req.params.id), req.user!.id) });
  } catch (err) { next(err); }
}

export async function assignRoute(req: Request, res: Response, next: NextFunction) {
  try {
    res.json({ route: await routesService.assignRoute(String(req.params.id), req.user!.id, req.body) });
  } catch (err) { next(err); }
}

export async function cancelRoute(req: Request, res: Response, next: NextFunction) {
  try {
    res.json({ route: await routesService.cancelRoute(String(req.params.id), req.user!.id) });
  } catch (err) { next(err); }
}

export async function driverRoutes(req: Request, res: Response, next: NextFunction) {
  try {
    res.json({ routes: await routesService.getDriverRoutes(req.user!.id) });
  } catch (err) { next(err); }
}

export async function driverAcceptRoute(req: Request, res: Response, next: NextFunction) {
  try {
    res.json({ route: await routesService.driverAcceptRoute(String(req.params.id), req.user!.id) });
  } catch (err) { next(err); }
}
