import { z } from 'zod';

export const inviteManagerSchema = z.object({
  farmId: z.string().min(1),
  email: z.string().email().toLowerCase(),
  canManageWorkers: z.boolean().optional(),
  canManageAttendance: z.boolean().optional(),
  canManageProduction: z.boolean().optional(),
  canViewReports: z.boolean().optional(),
  canManagePayments: z.boolean().optional(),
  canManageSettings: z.boolean().optional(),
  canInviteManagers: z.boolean().optional(),
});

export const updateManagerPermissionsSchema = z.object({
  canManageWorkers: z.boolean().optional(),
  canManageAttendance: z.boolean().optional(),
  canManageProduction: z.boolean().optional(),
  canViewReports: z.boolean().optional(),
  canManagePayments: z.boolean().optional(),
  canManageSettings: z.boolean().optional(),
  canInviteManagers: z.boolean().optional(),
});

export const acceptInvitationSchema = z.object({
  invitationId: z.string().min(1),
});

export type InviteManagerInput = z.infer<typeof inviteManagerSchema>;
export type UpdateManagerPermissionsInput = z.infer<typeof updateManagerPermissionsSchema>;
