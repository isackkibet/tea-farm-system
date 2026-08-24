import type { Role, UserStatus } from '../generated/prisma/client.js';

declare global {
  namespace Express {
    interface Request {
      user?: {
        id: string;
        role: Role;
        status: UserStatus;
      };
    }
  }
}

export {};
