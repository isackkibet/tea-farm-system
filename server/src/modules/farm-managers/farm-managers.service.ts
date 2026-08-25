import { prisma } from '../../lib/prisma.js';
import { ApiError } from '../../lib/api-error.js';
import type { InviteManagerInput, UpdateManagerPermissionsInput } from './farm-managers.schemas.js';

const INVITATION_EXPIRY_DAYS = 7;

function permissionsFromInput(input: Partial<InviteManagerInput>) {
  return {
    canManageWorkers: input.canManageWorkers ?? true,
    canManageAttendance: input.canManageAttendance ?? true,
    canManageProduction: input.canManageProduction ?? true,
    canViewReports: input.canViewReports ?? true,
    canManagePayments: input.canManagePayments ?? false,
    canManageSettings: input.canManageSettings ?? false,
    canInviteManagers: input.canInviteManagers ?? false,
  };
}

export async function inviteManager(ownerId: string, input: InviteManagerInput) {
  const farm = await prisma.farm.findUnique({ where: { id: input.farmId } });
  if (!farm) throw ApiError.notFound('Farm not found');
  if (farm.farmerId !== ownerId) throw ApiError.forbidden('Only the farm owner can invite managers');

  if (input.email.toLowerCase() === (await prisma.user.findUnique({ where: { id: ownerId } }))?.email) {
    throw ApiError.badRequest('You cannot invite yourself as a manager');
  }

  const recipient = await prisma.user.findUnique({ where: { email: input.email.toLowerCase() } });
  if (!recipient) throw ApiError.notFound('No user found with this email address. They must register first.');

  const existingManager = await prisma.farmManager.findUnique({
    where: { farmId_userId: { farmId: input.farmId, userId: recipient.id } },
  });
  if (existingManager) throw ApiError.conflict('This user is already a manager of this farm');

  const pendingInvitation = await prisma.farmInvitation.findFirst({
    where: { farmId: input.farmId, recipientEmail: input.email.toLowerCase(), status: 'PENDING' },
  });
  if (pendingInvitation) throw ApiError.conflict('An invitation is already pending for this user');

  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + INVITATION_EXPIRY_DAYS);

  const invitation = await prisma.farmInvitation.create({
    data: {
      farmId: input.farmId,
      senderId: ownerId,
      recipientId: recipient.id,
      recipientEmail: input.email.toLowerCase(),
      expiresAt,
      ...permissionsFromInput(input),
    },
    include: { farm: { select: { name: true } }, sender: { select: { id: true, name: true } } },
  });

  await prisma.notification.create({
    data: {
      userId: recipient.id,
      title: 'Farm Manager Invitation',
      body: `You've been invited to manage "${farm.name}" by a farm owner.`,
      type: 'MANAGER_INVITATION',
      metadata: { invitationId: invitation.id, farmId: input.farmId, farmName: farm.name },
    },
  });

  await prisma.auditLog.create({
    data: {
      userId: ownerId,
      action: 'MANAGER_INVITED',
      entity: 'farm_managers',
      entityId: invitation.id,
      metadata: { farmId: input.farmId, farmName: farm.name, invitedEmail: input.email },
    },
  });

  return invitation;
}

export async function listMyManagers(ownerId: string, farmId?: string) {
  const where: Record<string, unknown> = {
    farm: { farmerId: ownerId },
    ...(farmId ? { farmId } : {}),
  };

  return prisma.farmManager.findMany({
    where,
    include: {
      user: { select: { id: true, name: true, email: true, phone: true } },
      farm: { select: { id: true, name: true, location: true } },
    },
    orderBy: { createdAt: 'desc' },
  });
}

export async function updateManagerPermissions(ownerId: string, managerId: string, input: UpdateManagerPermissionsInput) {
  const manager = await prisma.farmManager.findUnique({
    where: { id: managerId },
    include: { farm: true },
  });
  if (!manager) throw ApiError.notFound('Manager not found');
  if (manager.farm.farmerId !== ownerId) throw ApiError.forbidden('Only the farm owner can update manager permissions');

  const updated = await prisma.farmManager.update({
    where: { id: managerId },
    data: input,
    include: {
      user: { select: { id: true, name: true, email: true, phone: true } },
      farm: { select: { id: true, name: true } },
    },
  });

  await prisma.auditLog.create({
    data: {
      userId: ownerId,
      action: 'MANAGER_PERMISSIONS_UPDATED',
      entity: 'farm_managers',
      entityId: managerId,
      metadata: { farmId: manager.farmId, managerUserId: manager.userId, changes: input },
    },
  });

  return updated;
}

export async function revokeManager(ownerId: string, managerId: string) {
  const manager = await prisma.farmManager.findUnique({
    where: { id: managerId },
    include: { farm: true },
  });
  if (!manager) throw ApiError.notFound('Manager not found');
  if (manager.farm.farmerId !== ownerId) throw ApiError.forbidden('Only the farm owner can revoke managers');

  await prisma.farmManager.delete({ where: { id: managerId } });

  await prisma.notification.create({
    data: {
      userId: manager.userId,
      title: 'Manager Access Revoked',
      body: `Your access to manage "${manager.farm.name}" has been revoked.`,
      type: 'MANAGER_REVOKED',
      metadata: { farmId: manager.farmId, farmName: manager.farm.name },
    },
  });

  await prisma.auditLog.create({
    data: {
      userId: ownerId,
      action: 'MANAGER_REVOKED',
      entity: 'farm_managers',
      entityId: managerId,
      metadata: { farmId: manager.farmId, managerUserId: manager.userId },
    },
  });

  return { deleted: true };
}

export async function acceptInvitation(userId: string, invitationId: string) {
  const invitation = await prisma.farmInvitation.findUnique({
    where: { id: invitationId },
    include: { farm: true },
  });
  if (!invitation) throw ApiError.notFound('Invitation not found');
  if (invitation.recipientId !== userId) throw ApiError.forbidden('This invitation is not for you');
  if (invitation.status !== 'PENDING') throw ApiError.badRequest('Invitation is no longer pending');
  if (new Date() > invitation.expiresAt) {
    await prisma.farmInvitation.update({ where: { id: invitationId }, data: { status: 'EXPIRED' } });
    throw ApiError.badRequest('Invitation has expired');
  }

  const [manager] = await prisma.$transaction([
    prisma.farmManager.create({
      data: {
        farmId: invitation.farmId,
        userId,
        canManageWorkers: invitation.canManageWorkers,
        canManageAttendance: invitation.canManageAttendance,
        canManageProduction: invitation.canManageProduction,
        canViewReports: invitation.canViewReports,
        canManagePayments: invitation.canManagePayments,
        canManageSettings: invitation.canManageSettings,
        canInviteManagers: invitation.canInviteManagers,
      },
    }),
    prisma.farmInvitation.update({
      where: { id: invitationId },
      data: { status: 'ACCEPTED' },
    }),
  ]);

  await prisma.notification.create({
    data: {
      userId: invitation.senderId,
      title: 'Invitation Accepted',
      body: `Your invitation to manage "${invitation.farm.name}" has been accepted.`,
      type: 'MANAGER_INVITATION_ACCEPTED',
      metadata: { farmId: invitation.farmId, farmName: invitation.farm.name, managerUserId: userId },
    },
  });

  await prisma.auditLog.create({
    data: {
      userId,
      action: 'MANAGER_INVITATION_ACCEPTED',
      entity: 'farm_managers',
      entityId: manager.id,
      metadata: { farmId: invitation.farmId, farmName: invitation.farm.name },
    },
  });

  return manager;
}

export async function rejectInvitation(userId: string, invitationId: string) {
  const invitation = await prisma.farmInvitation.findUnique({ where: { id: invitationId } });
  if (!invitation) throw ApiError.notFound('Invitation not found');
  if (invitation.recipientId !== userId) throw ApiError.forbidden('This invitation is not for you');
  if (invitation.status !== 'PENDING') throw ApiError.badRequest('Invitation is no longer pending');

  await prisma.farmInvitation.update({ where: { id: invitationId }, data: { status: 'REJECTED' } });

  return { rejected: true };
}

export async function getMyPendingInvitations(userId: string) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw ApiError.notFound('User not found');

  return prisma.farmInvitation.findMany({
    where: {
      OR: [
        { recipientId: userId, status: 'PENDING' },
        { recipientEmail: user.email.toLowerCase(), recipientId: null, status: 'PENDING' },
      ],
      expiresAt: { gt: new Date() },
    },
    include: {
      farm: { select: { id: true, name: true, location: true, sizeAcres: true } },
      sender: { select: { id: true, name: true } },
    },
    orderBy: { createdAt: 'desc' },
  });
}

export async function getMyManagedFarms(userId: string) {
  return prisma.farmManager.findMany({
    where: { userId },
    include: {
      farm: {
        include: {
          _count: { select: { workers: true } },
        },
      },
    },
  });
}

export async function checkFarmAccess(userId: string, farmId: string) {
  const farm = await prisma.farm.findUnique({ where: { id: farmId } });
  if (!farm) return null;

  if (farm.farmerId === userId) {
    return { role: 'OWNER' as const, permissions: {
      canManageWorkers: true,
      canManageAttendance: true,
      canManageProduction: true,
      canViewReports: true,
      canManagePayments: true,
      canManageSettings: true,
      canInviteManagers: true,
    }};
  }

  const manager = await prisma.farmManager.findUnique({
    where: { farmId_userId: { farmId, userId } },
  });
  if (!manager) return null;

  return {
    role: 'MANAGER' as const,
    permissions: {
      canManageWorkers: manager.canManageWorkers,
      canManageAttendance: manager.canManageAttendance,
      canManageProduction: manager.canManageProduction,
      canViewReports: manager.canViewReports,
      canManagePayments: manager.canManagePayments,
      canManageSettings: manager.canManageSettings,
      canInviteManagers: manager.canInviteManagers,
    },
  };
}
