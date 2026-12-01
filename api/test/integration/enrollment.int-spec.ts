import { randomUUID } from 'node:crypto';
import type { AvailabilityBlockView, SessionView } from '@contracts';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { bearer, createTestApp } from '../helpers/app';
import { createStudentAccount, disconnectDb, resetDb } from '../helpers/db';

const NOW = new Date('2027-01-01T00:00:00Z');

describe('enrollment', () => {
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

  it('A suspended student gets 403 when booking but can still list and cancel sessions', async () => {
    const server = app.getHttpServer();
    const admin = await bearer(app, randomUUID(), 'ENROLLMENT_ADMIN');
    const studentId = await createStudentAccount();
    const student = await bearer(app, studentId, 'STUDENT');
    const published = await request(server)
      .post('/coaches/me/availability')
      .set('Authorization', await bearer(app, randomUUID(), 'COACH'))
      .send({
        blocks: [
          { startsAt: '2027-01-04T09:00:00Z', endsAt: '2027-01-04T09:30:00Z' },
          { startsAt: '2027-01-04T10:00:00Z', endsAt: '2027-01-04T10:30:00Z' },
        ],
      })
      .expect(201);
    const [first, second] = published.body as AvailabilityBlockView[];
    await request(server)
      .post('/enrollment/students')
      .set('Authorization', admin)
      .send({ studentId, programName: 'Leadership' })
      .expect(201);
    const booked = await request(server)
      .post('/sessions')
      .set('Authorization', student)
      .send({ blockId: first.id })
      .expect(201);
    const sessionId = (booked.body as SessionView).id;

    await request(server)
      .post(`/enrollment/students/${studentId}/suspend`)
      .set('Authorization', admin)
      .expect(200);

    const refused = await request(server)
      .post('/sessions')
      .set('Authorization', student)
      .send({ blockId: second.id })
      .expect(403);
    expect(refused.body).toMatchObject({ code: 'BOOKING_NOT_ALLOWED' });
    const listed = await request(server)
      .get('/students/me/sessions')
      .set('Authorization', student)
      .expect(200);
    expect((listed.body as SessionView[]).map(({ id }) => id)).toEqual([
      sessionId,
    ]);
    await request(server)
      .post(`/sessions/${sessionId}/cancel`)
      .set('Authorization', student)
      .expect(200);
  });
});
