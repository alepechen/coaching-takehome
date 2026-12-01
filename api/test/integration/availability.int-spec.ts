import { randomUUID } from 'node:crypto';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { bearer, createTestApp } from '../helpers/app';
import { disconnectDb, resetDb } from '../helpers/db';

const NOW = new Date('2027-01-01T00:00:00Z');

describe('coach availability', () => {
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

  it('Publishing a block that overlaps an existing one returns 409', async () => {
    const authorization = await bearer(app, randomUUID(), 'COACH');
    const publish = (startsAt: string, endsAt: string) =>
      request(app.getHttpServer())
        .post('/coaches/me/availability')
        .set('Authorization', authorization)
        .send({ blocks: [{ startsAt, endsAt }] });

    await publish('2027-01-04T09:00:00Z', '2027-01-04T10:00:00Z').expect(201);

    const response = await publish(
      '2027-01-04T09:30:00Z',
      '2027-01-04T10:00:00Z',
    ).expect(409);
    expect(response.body).toMatchObject({ code: 'AVAILABILITY_OVERLAPS' });
  });
});
