import type { LoginResponse, UserView } from '@contracts';
import { setTokenProvider } from '../../shared/http/client';

const TOKEN_KEY = 'auth.token';
const USER_KEY = 'auth.user';

function readToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

// Registered on import, so it is in place before the first request is sent.
setTokenProvider(readToken);

export function readUser(): UserView | null {
  const stored = localStorage.getItem(USER_KEY);
  if (!readToken() || !stored) return null;
  try {
    return JSON.parse(stored) as UserView;
  } catch {
    return null;
  }
}

export function saveSession({ accessToken, user }: LoginResponse): void {
  localStorage.setItem(TOKEN_KEY, accessToken);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function clearSession(): void {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}
