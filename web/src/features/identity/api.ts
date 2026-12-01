import type {
  CoachView,
  LoginRequest,
  LoginResponse,
  StudentView,
} from '@contracts';
import { request } from '../../shared/http/client';

export function login(body: LoginRequest): Promise<LoginResponse> {
  return request('POST', '/auth/login', body);
}

export function getCoaches(): Promise<CoachView[]> {
  return request('GET', '/coaches');
}

export function getStudents(): Promise<StudentView[]> {
  return request('GET', '/students');
}
