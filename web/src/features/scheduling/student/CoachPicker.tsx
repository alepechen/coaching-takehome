import type { CoachView } from '@contracts';

export function CoachPicker({
  coaches,
  coachId,
  onChange,
}: {
  coaches: CoachView[];
  coachId: string;
  onChange: (coachId: string) => void;
}) {
  return (
    <label>
      Coach{' '}
      <select
        value={coachId}
        onChange={(event) => onChange(event.target.value)}
      >
        <option value="" disabled>
          Choose a coach
        </option>
        {coaches.map((coach) => (
          <option key={coach.id} value={coach.id}>
            {coach.displayName} ({coach.timeZone})
          </option>
        ))}
      </select>
    </label>
  );
}
