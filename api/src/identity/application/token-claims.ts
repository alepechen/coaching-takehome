import type { Role } from '@contracts';

/** What the access token carries, so that guards need no database lookup. */
export type TokenClaims = {
  sub: string;
  role: Role;
  timeZone: string;
};
