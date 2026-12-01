/** A stretch of time a coach offers. */
export type TimeRange = {
  startsAt: Date;
  endsAt: Date;
};

/** A published availability block: one bookable session. */
export type Block = TimeRange & {
  id: string;
  coachId: string;
};
