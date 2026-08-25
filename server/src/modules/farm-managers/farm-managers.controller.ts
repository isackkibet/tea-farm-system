import type { Request, Response } from 'express';
import * as service from './farm-managers.service.js';
import type { InviteManagerInput, UpdateManagerPermissionsInput } from './farm-managers.schemas.js';

export async function invite(req: Request, res: Response) {
  const invitation = await service.inviteManager(req.user!.id, req.body as InviteManagerInput);
  res.status(201).json({ invitation });
}

export async function listMyManagers(req: Request, res: Response) {
  const farmId = req.query.farmId as string | undefined;
  const managers = await service.listMyManagers(req.user!.id, farmId);
  res.json({ managers });
}

export async function updatePermissions(req: Request, res: Response) {
  const manager = await service.updateManagerPermissions(
    req.user!.id,
    String(req.params.id),
    req.body as UpdateManagerPermissionsInput,
  );
  res.json({ manager });
}

export async function revoke(req: Request, res: Response) {
  const result = await service.revokeManager(req.user!.id, String(req.params.id));
  res.json(result);
}

export async function accept(req: Request, res: Response) {
  const { invitationId } = req.body as { invitationId: string };
  const manager = await service.acceptInvitation(req.user!.id, invitationId);
  res.json({ manager });
}

export async function reject(req: Request, res: Response) {
  const { invitationId } = req.body as { invitationId: string };
  const result = await service.rejectInvitation(req.user!.id, invitationId);
  res.json(result);
}

export async function myPendingInvitations(req: Request, res: Response) {
  const invitations = await service.getMyPendingInvitations(req.user!.id);
  res.json({ invitations });
}

export async function myManagedFarms(req: Request, res: Response) {
  const farms = await service.getMyManagedFarms(req.user!.id);
  res.json({ farms });
}
