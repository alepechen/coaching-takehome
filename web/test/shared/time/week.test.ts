import { DateTime } from 'luxon';
import { expect, test } from 'vitest';
import { weekRange } from '../../../src/shared/time/week';

const TORONTO = 'America/Toronto';

function hoursBetween(from: string, to: string): number {
  return (Date.parse(to) - Date.parse(from)) / (60 * 60 * 1000);
}

function inToronto(iso: string): string {
  return DateTime.fromISO(iso, { zone: TORONTO }).toFormat(
    'ccc yyyy-MM-dd HH:mm',
  );
}

test('a regular Toronto week is 168 hours, Monday to Monday local', () => {
  const { from, to } = weekRange('2026-12-09T15:00:00Z', TORONTO);

  expect(inToronto(from)).toBe('Mon 2026-12-07 00:00');
  expect(inToronto(to)).toBe('Mon 2026-12-14 00:00');
  expect(hoursBetween(from, to)).toBe(168);
});

test('the Toronto week in which DST ends is 169 hours', () => {
  const { from, to } = weekRange('2026-10-28T15:00:00Z', TORONTO);

  expect(inToronto(from)).toBe('Mon 2026-10-26 00:00');
  expect(inToronto(to)).toBe('Mon 2026-11-02 00:00');
  expect(hoursBetween(from, to)).toBe(169);
});
