import { randomUUID } from 'node:crypto';
import type {
  AvailabilityBlockView,
  NotificationView,
  SessionView,
} from '@contracts';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { NotifyOnSessionEvents } from '../../src/notifications/adapters/notify-on-session-events';
import type { SessionBooked } from '../../src/scheduling/contracts/session-events';
import { bearer, createTestApp } from '../helpers/app';
import { disconnectDb, enrollStudent, resetDb } from '../helpers/db';

const NOW = new Date('2027-01-01T00:00:00Z');

describe('notifications', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    app = await createTestApp(NOW);
  });

  beforeEach(async () => {
    await resetDb();
  });

  afterAll(async () => {
    await app.close();
    await disconnectDb();
  });

  /** A coach publishes one block and an enrolled student books it. */
  async function bookOneSession() {
    const coachId = randomUUID();
    const studentId = randomUUID();
    await enrollStudent(studentId);
    const student = await bearer(app, studentId, 'STUDENT');
    const published = await request(app.getHttpServer())
      .post('/coaches/me/availability')
      .set('Authorization', await bearer(app, coachId, 'COACH'))
      .send({
        blocks: [
          { startsAt: '2027-01-04T09:00:00Z', endsAt: '2027-01-04T09:30:00Z' },
        ],
      })
      .expect(201);
    const [block] = published.body as AvailabilityBlockView[];
    const booked = await request(app.getHttpServer())
      .post('/sessions')
      .set('Authorization', student)
      .send({ blockId: block.id })
      .expect(201);
    const sessionId = (booked.body as SessionView).id;
    const payload = {
      sessionId,
      coachId,
      startsAt: '2027-01-04T09:00:00.000Z',
      endsAt: '2027-01-04T09:30:00.000Z',
    };
    return { student, sessionId, payload };
  }

  const inboxOf = async (authorization: string) => {
    const response = await request(app.getHttpServer())
      .get('/me/notifications')
      .set('Authorization', authorization)
      .expect(200);
    return response.body as NotificationView[];
  };

  it('Booking creates a SESSION_BOOKED notification for the student', async () => {
    const { student, payload } = await bookOneSession();

    expect(await inboxOf(student)).toEqual([
      expect.objectContaining({ type: 'SESSION_BOOKED', payload }),
    ]);
  });

  it('Cancelling a session creates a SESSION_CANCELLED notification for the student', async () => {
    const { student, sessionId, payload } = await bookOneSession();

    await request(app.getHttpServer())
      .post(`/sessions/${sessionId}/cancel`)
      .set('Authorization', student)
      .expect(200);

    // Newest first.
    expect(await inboxOf(student)).toEqual([
      expect.objectContaining({ type: 'SESSION_CANCELLED', payload }),
      expect.objectContaining({ type: 'SESSION_BOOKED', payload }),
    ]);
  });

  it('The same event delivered twice creates one notification', async () => {
    // A replay can't be produced over HTTP: every booking has a new event id.
    const studentId = randomUUID();
    const event: SessionBooked = {
      type: 'SESSION_BOOKED',
      eventId: randomUUID(),
      occurredAt: NOW.toISOString(),
      sessionId: randomUUID(),
      studentId,
      coachId: randomUUID(),
      startsAt: '2027-01-04T09:00:00.000Z',
      endsAt: '2027-01-04T09:30:00.000Z',
    };
    const notify = app.get(NotifyOnSessionEvents, { strict: false });

    await notify.sessionBooked(event);
    await notify.sessionBooked(event);

    expect(await inboxOf(await bearer(app, studentId, 'STUDENT'))).toHaveLength(
      1,
    );
  });
});
