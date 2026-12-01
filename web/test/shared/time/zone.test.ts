import { expect, test } from 'vitest';
import {
  formatInZone,
  groupByLocalDay,
  localToUtc,
  timeUntil,
} from '../../../src/shared/time/zone';

test('9:00 in Paris on a winter date is 08:00 UTC', () => {
  expect(localToUtc('2026-12-07', '09:00', 'Europe/Paris')).toBe(
    '2026-12-07T08:00:00.000Z',
  );
});

test("a slot is grouped under the viewer's local day, not the UTC day", () => {
  const slot = { startsAt: '2026-12-08T02:00:00Z' };

  expect(groupByLocalDay([slot], 'America/Toronto')).toEqual([
    { day: '2026-12-07', items: [slot] },
  ]);
});

test('hours are written with two digits, so 03:00 is not read as 3 pm', () => {
  expect(formatInZone('2026-12-07T08:00:00Z', 'America/Toronto', 'time')).toBe(
    '03:00',
  );
  expect(
    formatInZone('2026-12-07T08:00:00Z', 'America/Toronto', 'dayTime'),
  ).toBe('Mon Dec 7, 03:00');
});

test('timeUntil rounds down to hours, then minutes', () => {
  const now = '2026-12-07T00:00:00Z';

  expect(timeUntil('2026-12-07T12:30:00Z', now)).toBe('12 h');
  expect(timeUntil('2026-12-07T00:45:00Z', now)).toBe('45 min');
  expect(timeUntil('2026-12-07T00:00:30Z', now)).toBe('less than a minute');
});
