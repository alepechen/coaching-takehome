import { randomUUID } from 'node:crypto';
import type {
  AvailabilityBlockView,
  NotificationView,
  SessionView,
} from '@contracts';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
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

  it('Booking creates a SESSION_BOOKED notification for the student', async () => {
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

    const inbox = await request(app.getHttpServer())
      .get('/me/notifications')
      .set('Authorization', student)
      .expect(200);

    expect(inbox.body as NotificationView[]).toEqual([
      expect.objectContaining({
        type: 'SESSION_BOOKED',
        payload: {
          sessionId: (booked.body as SessionView).id,
          coachId,
          startsAt: '2027-01-04T09:00:00.000Z',
          endsAt: '2027-01-04T09:30:00.000Z',
        },
      }),
    ]);
  });
});
