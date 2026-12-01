import type { Role } from '@contracts';
import type { ReactNode } from 'react';
import { Navigate } from 'react-router';
import { useCurrentUser } from './hooks';

export function RequireRole({
  role,
  children,
}: {
  role: Role;
  children: ReactNode;
}) {
  const user = useCurrentUser();
  if (!user) return <Navigate to="/login" replace />;
  if (user.role !== role) return <Navigate to="/" replace />;
  return children;
}
