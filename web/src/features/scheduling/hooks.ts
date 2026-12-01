import type { DateRangeQuery, SessionScope } from '@contracts';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  bookSession,
  cancelSession,
  getMyAvailability,
  getMySessions,
  getOpenSlots,
  publishAvailability,
} from './api';

const schedulingKeys = {
  slots: ['scheduling', 'slots'] as const,
  slotsFor: (coachId: string, { from, to }: DateRangeQuery) =>
    [...schedulingKeys.slots, coachId, from, to] as const,
  mySessions: ['scheduling', 'my-sessions'] as const,
  mySessionsFor: (scope: SessionScope) =>
    [...schedulingKeys.mySessions, scope] as const,
  myAvailability: ['scheduling', 'my-availability'] as const,
  myAvailabilityFor: ({ from, to }: DateRangeQuery) =>
    [...schedulingKeys.myAvailability, from, to] as const,
};

export function useOpenSlots(coachId: string, range: DateRangeQuery) {
  return useQuery({
    queryKey: schedulingKeys.slotsFor(coachId, range),
    queryFn: () => getOpenSlots(coachId, range),
  });
}

export function useMySessions(scope: SessionScope) {
  return useQuery({
    queryKey: schedulingKeys.mySessionsFor(scope),
    queryFn: () => getMySessions(scope),
  });
}

// The callbacks below return the invalidation, so a mutation stays pending (and
// its buttons disabled) until the lists on screen are up to date.

export function useBookSession() {
  const queryClient = useQueryClient();
  const refreshSlots = () =>
    queryClient.invalidateQueries({ queryKey: schedulingKeys.slots });

  return useMutation({
    mutationFn: bookSession,
    onSuccess: () =>
      Promise.all([
        refreshSlots(),
        queryClient.invalidateQueries({ queryKey: schedulingKeys.mySessions }),
      ]),
    // Whatever went wrong, the list may be out of date.
    onError: refreshSlots,
  });
}

export function useCancelSession() {
  const queryClient = useQueryClient();
  const refreshMySessions = () =>
    queryClient.invalidateQueries({ queryKey: schedulingKeys.mySessions });

  return useMutation({
    mutationFn: cancelSession,
    onSuccess: () =>
      Promise.all([
        refreshMySessions(),
        queryClient.invalidateQueries({ queryKey: schedulingKeys.slots }),
      ]),
    onError: refreshMySessions,
  });
}

export function useMyAvailability(range: DateRangeQuery) {
  return useQuery({
    queryKey: schedulingKeys.myAvailabilityFor(range),
    queryFn: () => getMyAvailability(range),
  });
}

export function usePublishAvailability() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: publishAvailability,
    onSuccess: () =>
      queryClient.invalidateQueries({
        queryKey: schedulingKeys.myAvailability,
      }),
  });
}
