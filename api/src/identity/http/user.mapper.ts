import type { CoachView, StudentView, UserView } from '@contracts';
import type { User } from '../domain/user';

// Fields are listed one by one so nothing extra can leak into a response.

export function toUserView(user: User): UserView {
  const { id, email, role, displayName, timeZone } = user;
  return { id, email, role, displayName, timeZone };
}

export function toCoachView(user: User): CoachView {
  const { id, displayName, timeZone } = user;
  return { id, displayName, timeZone };
}

export function toStudentView(user: User): StudentView {
  const { id, displayName, email, timeZone } = user;
  return { id, displayName, email, timeZone };
}
