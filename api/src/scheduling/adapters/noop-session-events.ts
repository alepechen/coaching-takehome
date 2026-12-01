import { Injectable } from '@nestjs/common';
import type { SessionEvents } from '../ports/session-events.port';

/** Stub until the notifications module provides the real adapter. */
@Injectable()
export class NoopSessionEvents implements SessionEvents {
  sessionBooked(): Promise<void> {
    return Promise.resolve();
  }

  sessionCancelled(): Promise<void> {
    return Promise.resolve();
  }
}
