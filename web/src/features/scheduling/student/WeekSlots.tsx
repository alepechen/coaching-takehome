import type { DateRangeQuery } from '@contracts';
import { GENERIC_ERROR_MESSAGE } from '../../../shared/http/api-error';
import { formatInZone, groupByLocalDay } from '../../../shared/time/zone';
import { useOpenSlots } from '../hooks';

export function WeekSlots({
  coachId,
  range,
  timeZone,
  onBook,
  isBooking,
}: {
  coachId: string;
  range: DateRangeQuery;
  timeZone: string;
  onBook: (blockId: string) => void;
  isBooking: boolean;
}) {
  const slots = useOpenSlots(coachId, range);

  if (slots.isPending) return <p>Loading…</p>;
  if (slots.isError) return <p role="alert">{GENERIC_ERROR_MESSAGE}</p>;
  if (slots.data.length === 0) return <p>No open times this week.</p>;

  return groupByLocalDay(slots.data, timeZone).map(({ day, items }) => (
    <section key={day}>
      <h2>{formatInZone(items[0].startsAt, timeZone, 'day')}</h2>
      <ul>
        {items.map((slot) => (
          <li key={slot.id}>
            {formatInZone(slot.startsAt, timeZone, 'time')}–
            {formatInZone(slot.endsAt, timeZone, 'time')}{' '}
            <button
              type="button"
              disabled={isBooking}
              onClick={() => onBook(slot.id)}
            >
              Book
            </button>
          </li>
        ))}
      </ul>
    </section>
  ));
}
