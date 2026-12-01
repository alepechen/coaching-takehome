import { DateTime } from 'luxon';

const FORMATS = {
  day: 'ccc LLL d', // Mon Dec 7
  time: 'HH:mm', // 09:00 (24-hour, so 03:00 is never mistaken for 3 pm)
  dayTime: 'ccc LLL d, HH:mm', // Mon Dec 7, 09:00
} as const;

export type TimeStyle = keyof typeof FORMATS;

export function formatInZone(
  iso: string,
  tz: string,
  style: TimeStyle,
): string {
  return DateTime.fromISO(iso, { zone: tz })
    .setLocale('en-US') // not the browser's language
    .toFormat(FORMATS[style]);
}

/** Rough time left until `startsAtIso`, e.g. "12 h" or "45 min". */
export function timeUntil(startsAtIso: string, nowIso: string): string {
  const minutes = Math.floor(
    DateTime.fromISO(startsAtIso).diff(DateTime.fromISO(nowIso), 'minutes')
      .minutes,
  );
  if (minutes < 1) return 'less than a minute';
  if (minutes < 60) return `${minutes} min`;
  return `${Math.floor(minutes / 60)} h`;
}

export function addMinutes(iso: string, minutes: number): string {
  return DateTime.fromISO(iso).plus({ minutes }).toJSDate().toISOString();
}

/** Days come out in order, and so do the items within each day. */
export function groupByLocalDay<T extends { startsAt: string }>(
  items: readonly T[],
  tz: string,
): { day: string; items: T[] }[] {
  // Compare instants, because the strings may carry different offsets.
  const sorted = [...items].sort(
    (a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt),
  );
  const days = new Map<string, T[]>();
  for (const item of sorted) {
    const day = DateTime.fromISO(item.startsAt, { zone: tz }).toFormat(
      'yyyy-MM-dd',
    );
    const group = days.get(day);
    if (group) group.push(item);
    else days.set(day, [item]);
  }
  return Array.from(days, ([day, dayItems]) => ({ day, items: dayItems }));
}

/** `date` is 'yyyy-MM-dd' and `time` is 'HH:mm', both as local time in `tz`. */
export function localToUtc(date: string, time: string, tz: string): string {
  return DateTime.fromISO(`${date}T${time}`, { zone: tz })
    .toJSDate()
    .toISOString();
}
