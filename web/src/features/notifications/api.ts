import type { NotificationView } from '@contracts';
import { request } from '../../shared/http/client';

export function getMyNotifications(): Promise<NotificationView[]> {
  return request('GET', '/me/notifications');
}
