import type { UserView } from '@contracts';
import { useMutation, useQuery } from '@tanstack/react-query';
import { getCoaches, getStudents, login } from './api';
import { useAuth } from './auth-context';

const identityKeys = {
  coaches: ['identity', 'coaches'] as const,
  students: ['identity', 'students'] as const,
};

// The directories don't change during a session.
const DIRECTORY_STALE_TIME_MS = 60 * 60 * 1000;

export function useCurrentUser(): UserView | null {
  return useAuth().user;
}

export function useLogout(): () => void {
  return useAuth().signOut;
}

export function useLogin() {
  const { signIn } = useAuth();
  return useMutation({ mutationFn: login, onSuccess: signIn });
}

export function useCoaches() {
  return useQuery({
    queryKey: identityKeys.coaches,
    queryFn: getCoaches,
    staleTime: DIRECTORY_STALE_TIME_MS,
  });
}

export function useStudents() {
  return useQuery({
    queryKey: identityKeys.students,
    queryFn: getStudents,
    staleTime: DIRECTORY_STALE_TIME_MS,
  });
}
