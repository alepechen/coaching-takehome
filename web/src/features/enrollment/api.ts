// The one place that knows the enrollment endpoints.
import type { EnrollmentView, RegisterStudentRequest } from '@contracts';
import { request } from '../../shared/http/client';

export function getEnrollments(): Promise<EnrollmentView[]> {
  return request('GET', '/enrollment/students');
}

export function registerStudent(
  body: RegisterStudentRequest,
): Promise<EnrollmentView> {
  return request('POST', '/enrollment/students', body);
}

export function suspendStudent(studentId: string): Promise<EnrollmentView> {
  return request('POST', `/enrollment/students/${studentId}/suspend`);
}

export function reactivateStudent(studentId: string): Promise<EnrollmentView> {
  return request('POST', `/enrollment/students/${studentId}/reactivate`);
}
