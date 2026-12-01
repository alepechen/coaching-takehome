import { useState } from 'react';
import { GENERIC_ERROR_MESSAGE } from '../../../shared/http/api-error';
import { nowUtc } from '../../../shared/time/now';
import { weekRange } from '../../../shared/time/week';
import { formatInZone } from '../../../shared/time/zone';
import { useCoaches, useCurrentUser } from '../../identity';
import { schedulingErrorMessage } from '../errors';
import { useBookSession } from '../hooks';
import { CoachPicker } from './CoachPicker';
import { WeekSlots } from './WeekSlots';

export function BookPage() {
  const user = useCurrentUser();
  const coaches = useCoaches();
  // Lives here, not on a slot's row: the row may vanish when the list refreshes,
  // and the error message has to stay.
  const booking = useBookSession();
  const [coachId, setCoachId] = useState('');
  const [weekOffset, setWeekOffset] = useState(0);

  if (!user) return null;
  const { timeZone } = user;
  const range = weekRange(nowUtc(), timeZone, weekOffset);

  /** An old booking error doesn't belong to another coach or week. */
  function clearBookingError() {
    // Resetting a request in flight would re-enable the buttons.
    if (!booking.isPending) booking.reset();
  }

  function showWeek(offset: number) {
    clearBookingError();
    setWeekOffset(offset);
  }

  return (
    <>
      <h1>Book a session</h1>
      {coaches.isError && <p role="alert">{GENERIC_ERROR_MESSAGE}</p>}
      <CoachPicker
        coaches={coaches.data ?? []}
        coachId={coachId}
        onChange={(id) => {
          clearBookingError();
          setCoachId(id);
        }}
      />
      <p>
        <button type="button" onClick={() => showWeek(weekOffset - 1)}>
          Previous week
        </button>{' '}
        <button type="button" onClick={() => showWeek(0)}>
          This week
        </button>{' '}
        <button type="button" onClick={() => showWeek(weekOffset + 1)}>
          Next week
        </button>
      </p>
      <p>
        Week of {formatInZone(range.from, timeZone, 'day')}. Times are in{' '}
        {timeZone}.
      </p>
      {booking.error && (
        <p role="alert">{schedulingErrorMessage(booking.error)}</p>
      )}
      {coachId && (
        <WeekSlots
          coachId={coachId}
          range={range}
          timeZone={timeZone}
          onBook={(blockId) => booking.mutate({ blockId })}
          isBooking={booking.isPending}
        />
      )}
    </>
  );
}
