/** The only source of the current time in the application. */
export interface Clock {
  now(): Date;
}

export const CLOCK = Symbol('CLOCK');

export class SystemClock implements Clock {
  now(): Date {
    return new Date();
  }
}

/** A clock stopped at a given instant, for tests. */
export class FixedClock implements Clock {
  private readonly time: number;

  constructor(date: Date) {
    this.time = date.getTime();
  }

  now(): Date {
    return new Date(this.time);
  }
}
