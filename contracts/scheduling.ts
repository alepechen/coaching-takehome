export type DateRangeQuery = {
  from: string; // inclusive
  to: string;   // exclusive; from < to, at most 8 days
};

export type BlockInput = {
  startsAt: string;
  endsAt: string; // 30 or 60 minutes after startsAt
};

export type PublishAvailabilityRequest = {
  blocks: BlockInput[]; // 1 to 100
};

export type AvailabilityBlockView = {
  id: string;
  coachId: string;
  startsAt: string;
  endsAt: string;
  booked: boolean;
};

export type OpenSlotView = {
  id: string; // the availability block id, sent as blockId when booking
  coachId: string;
  startsAt: string;
  endsAt: string;
};

export type SessionStatus = 'BOOKED' | 'CANCELLED';

export type SessionScope = 'upcoming' | 'all';

export type ListMySessionsQuery = {
  scope?: SessionScope; // default 'upcoming'
};

export type BookSessionRequest = {
  blockId: string;
};

export type SessionView = {
  id: string;
  blockId: string;
  coachId: string;
  studentId: string;
  startsAt: string;
  endsAt: string;
  status: SessionStatus;
  bookedAt: string;
  cancelledAt: string | null;
  cancellable: boolean; // canCancel(session, clock.now()) at response time
};
