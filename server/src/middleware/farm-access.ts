import type { NextFunction, Request, Response } from 'express';
import { prisma } from '../lib/prisma.js';
import { ApiError } from '../lib/api-error.js';

export interface FarmAccess {
  role: 'OWNER' | 'MANAGER';
  permissions: {
    canManageWorkers: boolean;
    canManageAttendance: boolean;
    canManageProduction: boolean;
    canViewReports: boolean;
    canManagePayments: boolean;
    canManageSettings: boolean;
    canInviteManagers: boolean;
  };
}

declare global {
  namespace Express {
    interface Request {
      farmAccess?: FarmAccess;
    }
  }
}

export function requireFarmAccess(requiredPermission?: keyof FarmAccess['permissions']) {
  return async (req: Request, _res: Response, next: NextFunction) => {
    try {
      const farmId = req.params.farmId || req.query.farmId || req.body.farmId;
      if (!farmId) {
        throw ApiError.badRequest('farmId is required');
      }

      const farm = await prisma.farm.findUnique({ where: { id: String(farmId) } });
      if (!farm) throw ApiError.notFound('Farm not found');

      if (farm.farmerId === req.user!.id) {
        req.farmAccess = {
          role: 'OWNER',
          permissions: {
            canManageWorkers: true,
            canManageAttendance: true,
            canManageProduction: true,
            canViewReports: true,
            canManagePayments: true,
            canManageSettings: true,
            canInviteManagers: true,
          },
        };
        return next();
      }

      if (req.user!.role === 'ADMIN') {
        req.farmAccess = {
          role: 'OWNER',
          permissions: {
            canManageWorkers: true,
            canManageAttendance: true,
            canManageProduction: true,
            canViewReports: true,
            canManagePayments: true,
            canManageSettings: true,
            canInviteManagers: true,
          },
        };
        return next();
      }

      const manager = await prisma.farmManager.findUnique({
        where: { farmId_userId: { farmId: String(farmId), userId: req.user!.id } },
      });

      if (!manager) {
        throw ApiError.forbidden('You do not have access to this farm');
      }

      req.farmAccess = {
        role: 'MANAGER',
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

      if (requiredPermission && !req.farmAccess.permissions[requiredPermission]) {
        throw ApiError.forbidden(`You do not have permission: ${requiredPermission}`);
      }

      next();
    } catch (err) {
      next(err);
    }
  };
}

export async function checkFarmAccess(userId: string, farmId: string): Promise<FarmAccess | null> {
  const farm = await prisma.farm.findUnique({ where: { id: farmId } });
  if (!farm) return null;

  if (farm.farmerId === userId) {
    return {
      role: 'OWNER',
      permissions: {
        canManageWorkers: true, canManageAttendance: true, canManageProduction: true,
        canViewReports: true, canManagePayments: true, canManageSettings: true, canInviteManagers: true,
      },
    };
  }

  const manager = await prisma.farmManager.findUnique({
    where: { farmId_userId: { farmId, userId } },
  });
  if (!manager) return null;

  return {
    role: 'MANAGER',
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
