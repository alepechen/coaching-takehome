import type { Role } from '@contracts';
import type { User, UserCredentials } from '../domain/user';

export interface UserRepository {
  findCredentialsByEmail(email: string): Promise<UserCredentials | null>;
  findById(id: string): Promise<User | null>;
  /** Ordered by display name. */
  listByRole(role: Role): Promise<User[]>;
}

export const USER_REPOSITORY = Symbol('USER_REPOSITORY');
