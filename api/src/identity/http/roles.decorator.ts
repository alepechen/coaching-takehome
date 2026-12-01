import type { Role } from '@contracts';
import { Reflector } from '@nestjs/core';

/** Limits a route to the given roles, e.g. `@Roles(['COACH'])`. */
export const Roles = Reflector.createDecorator<Role[]>();
