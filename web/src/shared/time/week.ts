import { DateTime } from 'luxon';

/**
 * The Monday-to-Monday week in `tz` that contains the anchor, as UTC instants.
 * Both ends are local midnight, so a week with a DST change isn't 168 hours.
 */
export function weekRange(
  anchorIso: string,
  tz: string,
  offsetWeeks = 0,
): { from: string; to: string } {
  const monday = DateTime.fromISO(anchorIso, { zone: tz })
    .startOf('week')
    .plus({ weeks: offsetWeeks });

  return {
    from: monday.toJSDate().toISOString(),
    to: monday.plus({ weeks: 1 }).toJSDate().toISOString(),
  };
}
