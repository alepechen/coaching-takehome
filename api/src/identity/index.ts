// What other modules may import from identity. The guards are global, so
// modules only need the decorators.
export type { AuthenticatedUser } from './http/authenticated-user';
export { CurrentUser } from './http/current-user.decorator';
export { Public } from './http/public.decorator';
export { Roles } from './http/roles.decorator';
