import { randomUUID } from 'node:crypto';
import type {
  AvailabilityBlockView,
  OpenSlotView,
  SessionView,
} from '@contracts';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { bearer, createTestApp, warmUpPool } from '../helpers/app';
import { disconnectDb, enrollStudent, resetDb } from '../helpers/db';

const NOW = new Date('2027-01-01T00:00:00Z');

describe('booking', () => {
  let app: INestApplication<App>;
  const coachId = randomUUID();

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

  /** An enrolled student's `Authorization` header. */
  async function newStudent(): Promise<string> {
    const studentId = randomUUID();
    await enrollStudent(studentId);
    return bearer(app, studentId, 'STUDENT');
  }

  /** Publishes `count` consecutive 30-minute blocks and returns their ids. */
  async function publishSlots(count: number): Promise<string[]> {
    const first = Date.parse('2027-01-04T09:00:00Z');
    const at = (index: number) =>
      new Date(first + index * 30 * 60_000).toISOString();
    const response = await request(app.getHttpServer())
      .post('/coaches/me/availability')
      .set('Authorization', await bearer(app, coachId, 'COACH'))
      .send({
        blocks: Array.from({ length: count }, (_, index) => ({
          startsAt: at(index),
          endsAt: at(index + 1),
        })),
      })
      .expect(201);
    return (response.body as AvailabilityBlockView[]).map(({ id }) => id);
  }

  const book = (authorization: string, blockId: string) =>
    request(app.getHttpServer())
      .post('/sessions')
      .set('Authorization', authorization)
      .send({ blockId });

  /** Status and error code of each response, in a stable order. */
  const outcomes = (responses: request.Response[]) =>
    responses
      .map(({ status, body }) =>
        status === 201 ? '201' : `${status} ${(body as { code: string }).code}`,
      )
      .sort();

  it('Ten students book the same slot at once: exactly one succeeds, the rest get 409', async () => {
    const [slot] = await publishSlots(1);
    const students = await Promise.all(Array.from({ length: 10 }, newStudent));
    await warmUpPool(app, students.length);

    const responses = await Promise.all(
      students.map((student) => book(student, slot)),
    );

    expect(outcomes(responses)).toEqual([
      '201',
      ...Array<string>(9).fill('409 SLOT_ALREADY_BOOKED'),
    ]);
  });

  it('A student with 2 upcoming sessions books 3 slots at once: exactly one succeeds', async () => {
    const [first, second, ...others] = await publishSlots(5);
    const student = await newStudent();
    await book(student, first).expect(201);
    await book(student, second).expect(201);
    await warmUpPool(app, others.length);

    const responses = await Promise.all(
      others.map((slot) => book(student, slot)),
    );

    expect(outcomes(responses)).toEqual([
      '201',
      '422 BOOKING_LIMIT_REACHED',
      '422 BOOKING_LIMIT_REACHED',
    ]);
  });

  it('Cancelling a session reopens the slot for another student', async () => {
    const [slot] = await publishSlots(1);
    const [first, second] = [await newStudent(), await newStudent()];
    const openSlotIds = async () => {
      const response = await request(app.getHttpServer())
        .get(`/coaches/${coachId}/slots`)
        .query({ from: '2027-01-04T00:00:00Z', to: '2027-01-05T00:00:00Z' })
        .set('Authorization', second)
        .expect(200);
      return (response.body as OpenSlotView[]).map(({ id }) => id);
    };
    const booked = await book(first, slot).expect(201);
    await book(second, slot).expect(409);
    expect(await openSlotIds()).toEqual([]);

    await request(app.getHttpServer())
      .post(`/sessions/${(booked.body as SessionView).id}/cancel`)
      .set('Authorization', first)
      .expect(200);

    expect(await openSlotIds()).toEqual([slot]);
    await book(second, slot).expect(201);
  });
});
