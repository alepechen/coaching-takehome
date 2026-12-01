export type NotificationType = 'SESSION_BOOKED' | 'SESSION_CANCELLED';

export type SessionNotificationPayload = {
  sessionId: string;
  coachId: string;
  startsAt: string;
  endsAt: string;
};

export type NotificationView = {
  id: string;
  type: NotificationType;
  payload: SessionNotificationPayload;
  createdAt: string;
};
