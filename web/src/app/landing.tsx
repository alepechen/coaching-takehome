import type { Role } from '@contracts';
import { Navigate } from 'react-router';
import { useCurrentUser } from '../features/identity';

const LANDING_PATHS: Record<Role, string> = {
  STUDENT: '/student/book',
  COACH: '/coach/availability',
  ENROLLMENT_ADMIN: '/admin/students',
};

export function Landing() {
  const user = useCurrentUser();
  return <Navigate to={user ? LANDING_PATHS[user.role] : '/login'} replace />;
}
