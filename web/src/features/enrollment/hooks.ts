import type { RegisterStudentRequest } from '@contracts';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  getEnrollments,
  reactivateStudent,
  registerStudent,
  suspendStudent,
} from './api';

const enrollmentKeys = {
  enrollments: ['enrollment', 'enrollments'] as const,
};

export type EnrollmentAction =
  | ({ kind: 'register' } & RegisterStudentRequest)
  | { kind: 'suspend' | 'reactivate'; studentId: string };

function send(action: EnrollmentAction) {
  switch (action.kind) {
    case 'register': {
      const { studentId, programName } = action;
      return registerStudent({ studentId, programName });
    }
    case 'suspend':
      return suspendStudent(action.studentId);
    case 'reactivate':
      return reactivateStudent(action.studentId);
  }
}

export function useEnrollments() {
  return useQuery({
    queryKey: enrollmentKeys.enrollments,
    queryFn: getEnrollments,
  });
}

/** One mutation for all three, so a new action replaces the last one's error. */
export function useEnrollmentAction() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: send,
    // After an error too, because the table may be out of date. Returning the
    // promise keeps the button disabled until the table is current.
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: enrollmentKeys.enrollments }),
  });
}
