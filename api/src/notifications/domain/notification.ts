import type { NotificationType, SessionNotificationPayload } from '@contracts';

/** An inbox entry to store. Times stay structured, so readers format them. */
export type NewNotification = {
  eventId: string;
  recipientId: string;
  type: NotificationType;
  payload: SessionNotificationPayload;
};

export type Notification = {
  id: string;
  type: NotificationType;
  payload: SessionNotificationPayload;
  createdAt: Date;
};
