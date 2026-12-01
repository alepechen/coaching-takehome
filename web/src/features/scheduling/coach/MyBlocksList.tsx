import { useState } from 'react';
import { GENERIC_ERROR_MESSAGE } from '../../../shared/http/api-error';
import { nowUtc } from '../../../shared/time/now';
import { weekRange } from '../../../shared/time/week';
import { formatInZone, groupByLocalDay } from '../../../shared/time/zone';
import { WeekNav } from '../../../shared/ui/WeekNav';
import { useMyAvailability } from '../hooks';

export function MyBlocksList({ timeZone }: { timeZone: string }) {
  const [weekOffset, setWeekOffset] = useState(0);
  const range = weekRange(nowUtc(), timeZone, weekOffset);
  const blocks = useMyAvailability(range);

  return (
    <>
      <h2>My blocks</h2>
      <WeekNav
        offset={weekOffset}
        onChange={setWeekOffset}
        weekStart={range.from}
        timeZone={timeZone}
      />
      {blocks.isPending && <p>Loading…</p>}
      {blocks.isError && <p role="alert">{GENERIC_ERROR_MESSAGE}</p>}
      {blocks.data?.length === 0 && <p>No blocks this week.</p>}
      {groupByLocalDay(blocks.data ?? [], timeZone).map(({ day, items }) => (
        <section key={day}>
          <h3>{formatInZone(items[0].startsAt, timeZone, 'day')}</h3>
          <ul>
            {items.map((block) => (
              <li key={block.id}>
                {formatInZone(block.startsAt, timeZone, 'time')}–
                {formatInZone(block.endsAt, timeZone, 'time')}
                {block.booked && <strong> booked</strong>}
              </li>
            ))}
          </ul>
        </section>
      ))}
    </>
  );
}
