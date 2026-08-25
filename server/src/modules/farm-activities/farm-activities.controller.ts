import type { Request, Response } from 'express';
import * as service from './farm-activities.service.js';
import type { CreateActivityInput, UpdateActivityInput } from './farm-activities.schemas.js';

export async function create(req: Request, res: Response) {
  const activity = await service.createActivity(req.user!.id, req.body as CreateActivityInput);
  res.status(201).json({ activity });
}

export async function list(req: Request, res: Response) {
  const farmId = req.query.farmId as string;
  if (!farmId) {
    res.status(400).json({ error: 'farmId is required' });
    return;
  }
  const result = await service.listActivities(req.user!.id, {
    farmId,
    fieldId: req.query.fieldId as string | undefined,
    activityType: req.query.activityType as string | undefined,
    from: req.query.from as string | undefined,
    to: req.query.to as string | undefined,
    page: req.query.page ? Number(req.query.page) : undefined,
    limit: req.query.limit ? Number(req.query.limit) : undefined,
  });
  res.json(result);
}

export async function getOne(req: Request, res: Response) {
  const activity = await service.getActivity(req.user!.id, String(req.params.id));
  res.json({ activity });
}

export async function update(req: Request, res: Response) {
  const activity = await service.updateActivity(
    req.user!.id,
    String(req.params.id),
    req.body as UpdateActivityInput,
  );
  res.json({ activity });
}

export async function remove(req: Request, res: Response) {
  const result = await service.deleteActivity(req.user!.id, String(req.params.id));
  res.json(result);
}

export async function summary(req: Request, res: Response) {
  const farmId = req.query.farmId as string;
  if (!farmId) {
    res.status(400).json({ error: 'farmId is required' });
    return;
  }
  const result = await service.activitySummary(
    req.user!.id,
    farmId,
    req.query.from as string | undefined,
    req.query.to as string | undefined,
  );
  res.json(result);
}
