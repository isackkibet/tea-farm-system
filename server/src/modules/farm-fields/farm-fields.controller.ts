import type { Request, Response } from 'express';
import * as service from './farm-fields.service.js';
import type { CreateFieldInput, UpdateFieldInput } from './farm-fields.schemas.js';

export async function create(req: Request, res: Response) {
  const field = await service.createField(req.user!.id, req.body as CreateFieldInput);
  res.status(201).json({ field });
}

export async function list(req: Request, res: Response) {
  const farmId = req.query.farmId as string;
  if (!farmId) {
    res.status(400).json({ error: 'farmId is required' });
    return;
  }
  const fields = await service.listFields(req.user!.id, farmId);
  res.json({ fields });
}

export async function getOne(req: Request, res: Response) {
  const field = await service.getField(req.user!.id, String(req.params.id));
  res.json({ field });
}

export async function update(req: Request, res: Response) {
  const field = await service.updateField(
    req.user!.id,
    String(req.params.id),
    req.body as UpdateFieldInput,
  );
  res.json({ field });
}

export async function remove(req: Request, res: Response) {
  const result = await service.deleteField(req.user!.id, String(req.params.id));
  res.json(result);
}

export async function stats(req: Request, res: Response) {
  const farmId = req.query.farmId as string;
  if (!farmId) {
    res.status(400).json({ error: 'farmId is required' });
    return;
  }
  const result = await service.fieldStats(req.user!.id, farmId);
  res.json(result);
}
