import { formatInZone } from '../time/zone';

/** `offset` counts weeks from the current one. */
export function WeekNav({
  offset,
  onChange,
  weekStart,
  timeZone,
}: {
  offset: number;
  onChange: (offset: number) => void;
  weekStart: string;
  timeZone: string;
}) {
  return (
    <>
      <p className="week-nav">
        <button type="button" onClick={() => onChange(offset - 1)}>
          Previous week
        </button>{' '}
        <button type="button" onClick={() => onChange(0)}>
          This week
        </button>{' '}
        <button type="button" onClick={() => onChange(offset + 1)}>
          Next week
        </button>
      </p>
      <p>
        Week of {formatInZone(weekStart, timeZone, 'day')}. Times are in{' '}
        {timeZone}.
      </p>
    </>
  );
}
