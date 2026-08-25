import { Router } from 'express';
import { z } from 'zod';
import { authenticate, requireRole } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { inviteManagerSchema, updateManagerPermissionsSchema } from './farm-managers.schemas.js';
import * as controller from './farm-managers.controller.js';

const router = Router();

router.use(authenticate);

const invitationActionSchema = z.object({ invitationId: z.string().min(1) });

// Owner: invite a manager to my farm
router.post('/invite', requireRole('FARMER', 'ADMIN'), validate(inviteManagerSchema), controller.invite);

// Owner: list managers across my farms
router.get('/', requireRole('FARMER', 'ADMIN'), controller.listMyManagers);

// Owner: update a manager's permissions
router.patch('/:id', requireRole('FARMER', 'ADMIN'), validate(updateManagerPermissionsSchema), controller.updatePermissions);

// Owner: revoke a manager
router.delete('/:id', requireRole('FARMER', 'ADMIN'), controller.revoke);

// Manager: accept an invitation
router.post('/accept', validate(invitationActionSchema), controller.accept);

// Manager: reject an invitation
router.post('/reject', validate(invitationActionSchema), controller.reject);

// Manager: view my pending invitations
router.get('/invitations', controller.myPendingInvitations);

// Manager: view farms I manage
router.get('/my-farms', requireRole('MANAGER', 'ADMIN'), controller.myManagedFarms);

export default router;
