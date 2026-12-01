import type { Enrollment } from './enrollment';

/** Only an ACTIVE enrollment may book. No enrollment at all means no booking. */
export function canBook(
  enrollment: Pick<Enrollment, 'status'> | null,
): boolean {
  return enrollment?.status === 'ACTIVE';
}
