import type { LoginResponse } from '@contracts';
import { useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { setUnauthorizedHandler } from '../../shared/http/client';
import { AuthContext } from './auth-context';
import { clearSession, readUser, saveSession } from './session-storage';

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [user, setUser] = useState(readUser);

  const signIn = useCallback((response: LoginResponse) => {
    saveSession(response);
    setUser(response.user);
  }, []);

  const signOut = useCallback(() => {
    clearSession();
    // The next user on this tab must never see this user's data.
    queryClient.clear();
    setUser(null);
  }, [queryClient]);

  useEffect(() => {
    setUnauthorizedHandler(signOut);
    return () => setUnauthorizedHandler(null);
  }, [signOut]);

  const auth = useMemo(
    () => ({ user, signIn, signOut }),
    [user, signIn, signOut],
  );

  return <AuthContext value={auth}>{children}</AuthContext>;
}
