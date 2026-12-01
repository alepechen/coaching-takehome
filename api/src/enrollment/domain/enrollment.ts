import type { EnrollmentStatus } from '@contracts';

export type Enrollment = {
  studentId: string;
  programName: string;
  status: EnrollmentStatus;
  updatedAt: Date;
};
