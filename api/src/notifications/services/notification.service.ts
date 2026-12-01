import { Injectable } from '@nestjs/common';
import type { NewNotification, Notification } from '../domain/notification';
import { NotificationRepository } from '../repositories/notification.repository';

@Injectable()
export class NotificationService {
  constructor(private readonly notifications: NotificationRepository) {}

  notify(notification: NewNotification): Promise<void> {
    return this.notifications.save(notification);
  }

  listMine(recipientId: string): Promise<Notification[]> {
    return this.notifications.listFor(recipientId);
  }
}
