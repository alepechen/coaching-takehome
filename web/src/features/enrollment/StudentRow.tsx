import type { EnrollmentView, StudentView } from '@contracts';
import { useState } from 'react';
import type { SyntheticEvent } from 'react';
import { enrollmentErrorMessage } from './errors';
import { useEnrollmentAction } from './hooks';

/** `enrollment` is undefined for a student who was never registered. */
export function StudentRow({
  student,
  enrollment,
}: {
  student: StudentView;
  enrollment: EnrollmentView | undefined;
}) {
  // Per row, so each button waits only for its own request.
  const action = useEnrollmentAction();
  const [programName, setProgramName] = useState('');
  const studentId = student.id;

  function register(event: SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    action.mutate({ kind: 'register', studentId, programName });
  }

  function renderAction() {
    if (!enrollment) {
      return (
        <form onSubmit={register}>
          <input
            aria-label={`Program for ${student.displayName}`}
            placeholder="Program name"
            required
            value={programName}
            onChange={(event) => setProgramName(event.target.value)}
          />{' '}
          <button type="submit" disabled={action.isPending}>
            Register
          </button>
        </form>
      );
    }
    const kind = enrollment.status === 'ACTIVE' ? 'suspend' : 'reactivate';
    return (
      <button
        type="button"
        disabled={action.isPending}
        onClick={() => action.mutate({ kind, studentId })}
      >
        {kind === 'suspend' ? 'Suspend' : 'Reactivate'}
      </button>
    );
  }

  return (
    <tr>
      <td>{student.displayName}</td>
      <td>{student.email}</td>
      <td>{enrollment?.programName ?? '—'}</td>
      <td>{enrollment?.status ?? 'Not enrolled'}</td>
      <td>
        {renderAction()}
        {action.error && (
          <p role="alert">{enrollmentErrorMessage(action.error)}</p>
        )}
      </td>
    </tr>
  );
}
