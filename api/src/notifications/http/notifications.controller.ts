import type { NotificationView } from '@contracts';
import { Controller, Get } from '@nestjs/common';
import { CurrentUser } from '../../identity';
import type { AuthenticatedUser } from '../../identity';
import { NotificationService } from '../services/notification.service';
import { toNotificationView } from './notification.mapper';

@Controller('me/notifications')
export class NotificationsController {
  constructor(private readonly notifications: NotificationService) {}

  /** Any signed-in user; newest first. */
  @Get()
  async mine(
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<NotificationView[]> {
    const notifications = await this.notifications.listMine(user.id);
    return notifications.map(toNotificationView);
  }
}
