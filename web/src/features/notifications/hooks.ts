import { useQuery } from '@tanstack/react-query';
import { useEffect } from 'react';
import { getMyNotifications } from './api';

const notificationKeys = {
  inbox: ['notifications', 'inbox'] as const,
};

// No other feature tells the inbox about changes, so it asks again whenever it
// is opened or the user comes back to it.
export function useMyNotifications() {
  const inbox = useQuery({
    queryKey: notificationKeys.inbox,
    queryFn: getMyNotifications,
    staleTime: 0,
    refetchOnMount: 'always',
  });
  const { refetch } = inbox;

  // TanStack Query only watches tab visibility. A window that stayed visible
  // beside another one fires nothing but `focus`.
  useEffect(() => {
    // Switching tabs fires both events: join the request already in flight.
    const refresh = () => void refetch({ cancelRefetch: false });
    window.addEventListener('focus', refresh);
    return () => window.removeEventListener('focus', refresh);
  }, [refetch]);

  return inbox;
}
