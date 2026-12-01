import type { SessionNotificationPayload } from '@contracts';
import { Injectable } from '@nestjs/common';
import type { Prisma } from '../../generated/prisma/client';
import { PrismaService } from '../../shared/prisma.service';
import type { NewNotification, Notification } from '../domain/notification';

@Injectable()
export class NotificationRepository {
  constructor(private readonly prisma: PrismaService) {}

  /** Saving the same event twice is a no-op, thanks to the unique `event_id`. */
  async save({ payload, ...notification }: NewNotification): Promise<void> {
    await this.prisma.notification.createMany({
      data: [{ ...notification, payload: { ...payload } }],
      skipDuplicates: true,
    });
  }

  /** Newest first. */
  async listFor(recipientId: string): Promise<Notification[]> {
    const rows = await this.prisma.notification.findMany({
      where: { recipientId },
      select: { id: true, type: true, payload: true, createdAt: true },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    });
    return rows.map(({ payload, ...row }) => ({
      ...row,
      payload: toPayload(payload),
    }));
  }
}

/** Reads back what `save` wrote. A row that doesn't match is a bug: fail loudly. */
function toPayload(json: Prisma.JsonValue): SessionNotificationPayload {
  if (typeof json === 'object' && json !== null && !Array.isArray(json)) {
    const { sessionId, coachId, startsAt, endsAt } = json;
    if (
      typeof sessionId === 'string' &&
      typeof coachId === 'string' &&
      typeof startsAt === 'string' &&
      typeof endsAt === 'string'
    ) {
      return { sessionId, coachId, startsAt, endsAt };
    }
  }
  throw new Error('Stored notification payload has an unexpected shape');
}
