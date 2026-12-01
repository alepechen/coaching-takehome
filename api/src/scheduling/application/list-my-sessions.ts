import type { SessionScope } from '@contracts';
import { Inject, Injectable } from '@nestjs/common';
import { CLOCK } from '../../shared/clock';
import type { Clock } from '../../shared/clock';
import { withCancellable } from './session-with-cancellable';
import type { SessionWithCancellable } from './session-with-cancellable';
import { SESSION_REPOSITORY } from './session.repository';
import type { SessionRepository } from './session.repository';

/** No access check: suspended students can still see their sessions. */
@Injectable()
export class ListMySessions {
  constructor(
    @Inject(SESSION_REPOSITORY) private readonly sessions: SessionRepository,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async execute(
    studentId: string,
    scope: SessionScope,
  ): Promise<SessionWithCancellable[]> {
    const now = this.clock.now();
    const sessions =
      scope === 'all'
        ? await this.sessions.listAll(studentId)
        : await this.sessions.listUpcoming(studentId, now);
    return sessions.map((session) => withCancellable(session, now));
  }
}
