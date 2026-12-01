import type { NotificationView } from '@contracts';
import type { Notification } from '../domain/notification';

export function toNotificationView(
  notification: Notification,
): NotificationView {
  const { id, type, payload, createdAt } = notification;
  return { id, type, payload, createdAt: createdAt.toISOString() };
}
