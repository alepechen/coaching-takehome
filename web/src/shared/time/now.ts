/** The only place that reads the clock; everything else takes `now` as input. */
export function nowUtc(): string {
  return new Date().toISOString();
}
