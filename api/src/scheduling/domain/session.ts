import type { SessionStatus } from '@contracts';
import type { TimeRange } from './block';

export type Session = TimeRange & {
  id: string;
  blockId: string;
  coachId: string;
  studentId: string;
  status: SessionStatus;
  bookedAt: Date;
  cancelledAt: Date | null;
};
