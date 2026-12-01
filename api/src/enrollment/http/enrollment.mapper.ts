import type { EnrollmentView } from '@contracts';
import type { Enrollment } from '../domain/enrollment';

export function toEnrollmentView(enrollment: Enrollment): EnrollmentView {
  return {
    studentId: enrollment.studentId,
    programName: enrollment.programName,
    status: enrollment.status,
    updatedAt: enrollment.updatedAt.toISOString(),
  };
}
