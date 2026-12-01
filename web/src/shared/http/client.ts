import type { ApiErrorBody } from '@contracts';
import { ApiError, GENERIC_ERROR_MESSAGE } from './api-error';

const BASE_URL = import.meta.env.VITE_API_BASE ?? '/api';
const LOGIN_PATH = '/auth/login';

let readToken: () => string | null = () => null;
let onUnauthorized: (() => void) | null = null;

/** The feature that owns the token says where to read it from. */
export function setTokenProvider(provider: () => string | null): void {
  readToken = provider;
}

export function setUnauthorizedHandler(handler: (() => void) | null): void {
  onUnauthorized = handler;
}

export async function request<T>(
  method: 'GET' | 'POST',
  path: string,
  body?: unknown,
): Promise<T> {
  const headers = new Headers();
  const token = readToken();
  if (token) headers.set('Authorization', `Bearer ${token}`);
  if (body !== undefined) headers.set('Content-Type', 'application/json');

  const res = await fetch(`${BASE_URL}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });

  if (!res.ok) {
    // A wrong password is also a 401, and must not sign anyone out.
    if (res.status === 401 && path !== LOGIN_PATH) onUnauthorized?.();
    throw await toApiError(res);
  }
  return (await res.json()) as T;
}

async function toApiError(res: Response): Promise<ApiError> {
  // Not every error is JSON, e.g. the dev proxy's page when the API is down.
  const body: unknown = await res.json().catch(() => null);
  return isApiErrorBody(body)
    ? new ApiError(res.status, body.code, body.message)
    : new ApiError(res.status, 'UNKNOWN', GENERIC_ERROR_MESSAGE);
}

function isApiErrorBody(body: unknown): body is ApiErrorBody {
  return (
    typeof body === 'object' &&
    body !== null &&
    'code' in body &&
    typeof body.code === 'string' &&
    'message' in body &&
    typeof body.message === 'string'
  );
}
