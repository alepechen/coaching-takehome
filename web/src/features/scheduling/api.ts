import type {
  AvailabilityBlockView,
  BookSessionRequest,
  DateRangeQuery,
  OpenSlotView,
  PublishAvailabilityRequest,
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

export function publishAvailability(
  body: PublishAvailabilityRequest,
): Promise<AvailabilityBlockView[]> {
  return request('POST', '/coaches/me/availability', body);
}

export function getMyAvailability({
  from,
  to,
}: DateRangeQuery): Promise<AvailabilityBlockView[]> {
  const query = new URLSearchParams({ from, to });
  return request('GET', `/coaches/me/availability?${query.toString()}`);
}
