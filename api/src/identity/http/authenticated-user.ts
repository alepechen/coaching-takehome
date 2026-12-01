import type { Role } from '@contracts';
import type { Request } from 'express';

export type AuthenticatedUser = {
  id: string;
  role: Role;
  timeZone: string;
};

/** The request once JwtAuthGuard has run. */
export type AuthenticatedRequest = Request & { user?: AuthenticatedUser };
