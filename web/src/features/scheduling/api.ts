import type {
  BookSessionRequest,
  DateRangeQuery,
  OpenSlotView,
  SessionScope,
  SessionView,
} from '@contracts';
import { request } from '../../shared/http/client';

export function getOpenSlots(
  coachId: string,
  { from, to }: DateRangeQuery,
): Promise<OpenSlotView[]> {
  const query = new URLSearchParams({ from, to });
  return request('GET', `/coaches/${coachId}/slots?${query.toString()}`);
}

export function bookSession(body: BookSessionRequest): Promise<SessionView> {
  return request('POST', '/sessions', body);
}

export function getMySessions(scope: SessionScope): Promise<SessionView[]> {
  const query = new URLSearchParams({ scope });
  return request('GET', `/students/me/sessions?${query.toString()}`);
}

export function cancelSession(sessionId: string): Promise<SessionView> {
  return request('POST', `/sessions/${sessionId}/cancel`);
}
