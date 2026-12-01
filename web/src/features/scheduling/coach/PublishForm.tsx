import { useState } from 'react';
import type { SyntheticEvent } from 'react';
import { addMinutes, localToUtc } from '../../../shared/time/zone';
import { schedulingErrorMessage } from '../errors';
import { usePublishAvailability } from '../hooks';

// Business hours only: 08:00 to 17:30.
const START_TIMES = [
  '08',
  '09',
  '10',
  '11',
  '12',
  '13',
  '14',
  '15',
  '16',
  '17',
].flatMap((hour) => [`${hour}:00`, `${hour}:30`]);

const DURATIONS_MINUTES = [30, 60];

/** `timeZone` is the coach's: the date and time typed here are local to it. */
export function PublishForm({ timeZone }: { timeZone: string }) {
  const publishing = usePublishAvailability();
  // The values stay after publishing, whether it worked or not.
  const [date, setDate] = useState('');
  const [startTime, setStartTime] = useState('09:00');
  const [duration, setDuration] = useState(30);

  function handleSubmit(event: SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    const startsAt = localToUtc(date, startTime, timeZone);
    publishing.mutate({
      blocks: [{ startsAt, endsAt: addMinutes(startsAt, duration) }],
    });
  }

  return (
    <form className="form-row" onSubmit={handleSubmit}>
      <label>
        Date{' '}
        <input
          type="date"
          required
          value={date}
          onChange={(event) => setDate(event.target.value)}
        />
      </label>{' '}
      <label>
        Start time{' '}
        <select
          value={startTime}
          onChange={(event) => setStartTime(event.target.value)}
        >
          {START_TIMES.map((time) => (
            <option key={time}>{time}</option>
          ))}
        </select>
      </label>{' '}
      <label>
        Duration{' '}
        <select
          value={duration}
          onChange={(event) => setDuration(Number(event.target.value))}
        >
          {DURATIONS_MINUTES.map((minutes) => (
            <option key={minutes} value={minutes}>
              {minutes} minutes
            </option>
          ))}
        </select>
      </label>{' '}
      <button type="submit" disabled={publishing.isPending}>
        Publish
      </button>
      {publishing.error && (
        <p role="alert">{schedulingErrorMessage(publishing.error)}</p>
      )}
    </form>
  );
}
