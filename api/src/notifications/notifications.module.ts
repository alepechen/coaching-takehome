import { Module } from '@nestjs/common';
import { NotifyOnSessionEvents } from './adapters/notify-on-session-events';
import { NotificationsController } from './http/notifications.controller';
import { NotificationRepository } from './repositories/notification.repository';
import { NotificationService } from './services/notification.service';

@Module({
  controllers: [NotificationsController],
  providers: [
    NotificationRepository,
    NotificationService,
    NotifyOnSessionEvents,
  ],
  exports: [NotifyOnSessionEvents],
})
export class NotificationsModule {}
