import type { LoginResponse, UserView } from '@contracts';
import { createContext, useContext } from 'react';

export type Auth = {
  user: UserView | null;
  signIn: (response: LoginResponse) => void;
  signOut: () => void;
};

export const AuthContext = createContext<Auth | null>(null);

export function useAuth(): Auth {
  const auth = useContext(AuthContext);
  if (!auth) throw new Error('AuthProvider is missing');
  return auth;
}
