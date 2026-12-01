import { expect, test } from 'vitest';
import { groupByLocalDay, localToUtc } from './zone';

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
