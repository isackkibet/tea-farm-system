import type { Request, Response, NextFunction } from 'express';
import * as service from './transport.service.js';

// ── Vehicles ──────────────────────────────────────────────────────────────

export async function createVehicle(req: Request, res: Response, next: NextFunction) {
  try {
    res.status(201).json({ vehicle: await service.createVehicle(req.user!.id, req.body) });
  } catch (err) { next(err); }
}

export async function listVehicles(req: Request, res: Response, next: NextFunction) {
  try {
    res.json({ vehicles: await service.listVehicles(req.user!.id) });
  } catch (err) { next(err); }
}

export async function getVehicle(req: Request, res: Response, next: NextFunction) {
  try {
    res.json({ vehicle: await service.getVehicle(String(req.params.id), req.user!.id) });
  } catch (err) { next(err); }
}

export async function updateVehicle(req: Request, res: Response, next: NextFunction) {
  try {
    res.json({ vehicle: await service.updateVehicle(String(req.params.id), req.user!.id, req.body) });
  } catch (err) { next(err); }
}

export async function deleteVehicle(req: Request, res: Response, next: NextFunction) {
  try {
    res.json(await service.deleteVehicle(String(req.params.id), req.user!.id));
  } catch (err) { next(err); }
}

// ── Drivers ───────────────────────────────────────────────────────────────

export async function createDriver(req: Request, res: Response, next: NextFunction) {
  try {
    res.status(201).json({ driver: await service.createDriver(req.user!.id, req.body) });
  } catch (err) { next(err); }
}

export async function listDrivers(req: Request, res: Response, next: NextFunction) {
  try {
    res.json({ drivers: await service.listDrivers(req.user!.id) });
  } catch (err) { next(err); }
}

export async function getDriver(req: Request, res: Response, next: NextFunction) {
  try {
    res.json({ driver: await service.getDriver(String(req.params.id), req.user!.id) });
  } catch (err) { next(err); }
}

export async function updateDriver(req: Request, res: Response, next: NextFunction) {
  try {
    res.json({ driver: await service.updateDriver(String(req.params.id), req.user!.id, req.body) });
  } catch (err) { next(err); }
}

export async function deleteDriver(req: Request, res: Response, next: NextFunction) {
  try {
    res.json(await service.deleteDriver(String(req.params.id), req.user!.id));
  } catch (err) { next(err); }
}

// ── Pickups ───────────────────────────────────────────────────────────────

export async function createPickup(req: Request, res: Response, next: NextFunction) {
  try {
    res.status(201).json({ pickup: await service.createPickup(req.user!.id, req.body) });
  } catch (err) { next(err); }
}

export async function listPickups(req: Request, res: Response, next: NextFunction) {
  try {
    const { status, farmId } = req.query as { status?: string; farmId?: string };
    res.json({ pickups: await service.listPickups(req.user!.id, { status, farmId }) });
  } catch (err) { next(err); }
}

export async function getPickup(req: Request, res: Response, next: NextFunction) {
  try {
    res.json({ pickup: await service.getPickup(String(req.params.id), req.user!.id) });
  } catch (err) { next(err); }
}

export async function updatePickupStatus(req: Request, res: Response, next: NextFunction) {
  try {
    res.json({ pickup: await service.updatePickupStatus(String(req.params.id), req.user!.id, req.body) });
  } catch (err) { next(err); }
}

export async function assignDriver(req: Request, res: Response, next: NextFunction) {
  try {
    res.json({ pickup: await service.assignDriver(String(req.params.id), req.user!.id, req.body) });
  } catch (err) { next(err); }
}

// ── Location Tracking ─────────────────────────────────────────────────────

export async function updateLocation(req: Request, res: Response, next: NextFunction) {
  try {
    res.json(await service.updateDriverLocation(String(req.params.id), req.user!.id, req.body));
  } catch (err) { next(err); }
}

export async function getLocations(req: Request, res: Response, next: NextFunction) {
  try {
    res.json({ locations: await service.getPickupLocations(String(req.params.id), req.user!.id) });
  } catch (err) { next(err); }
}

export async function getLatestLocation(req: Request, res: Response, next: NextFunction) {
  try {
    res.json(await service.getLatestLocation(String(req.params.id), req.user!.id));
  } catch (err) { next(err); }
}

// ── Loading Records ───────────────────────────────────────────────────────

export async function upsertLoadingRecord(req: Request, res: Response, next: NextFunction) {
  try {
    res.json({ record: await service.upsertLoadingRecord(String(req.params.id), req.user!.id, req.body) });
  } catch (err) { next(err); }
}

export async function getLoadingRecord(req: Request, res: Response, next: NextFunction) {
  try {
    res.json(await service.getLoadingRecord(String(req.params.id), req.user!.id));
  } catch (err) { next(err); }
}

// ── Dashboard ─────────────────────────────────────────────────────────────

export async function getStats(req: Request, res: Response, next: NextFunction) {
  try {
    res.json(await service.getTransportStats(req.user!.id));
  } catch (err) { next(err); }
}

// ── Driver App (Expo-ready) ───────────────────────────────────────────────

export async function driverPickups(req: Request, res: Response, next: NextFunction) {
  try {
    res.json({ pickups: await service.getDriverPickups(req.user!.id) });
  } catch (err) { next(err); }
}

export async function driverPickupDetail(req: Request, res: Response, next: NextFunction) {
  try {
    res.json({ pickup: await service.getDriverPickupDetail(String(req.params.id), req.user!.id) });
  } catch (err) { next(err); }
}
