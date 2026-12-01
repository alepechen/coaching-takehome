import type {
  SessionBooked,
  SessionCancelled,
} from '../contracts/session-events';

export interface SessionEvents {
  sessionBooked(e: SessionBooked): Promise<void>;
  sessionCancelled(e: SessionCancelled): Promise<void>;
}

export const SESSION_EVENTS = Symbol('SESSION_EVENTS');
