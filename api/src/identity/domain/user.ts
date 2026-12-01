import type { UserView } from '@contracts';

export type User = UserView;

export type UserCredentials = {
  user: User;
  passwordHash: string;
};
