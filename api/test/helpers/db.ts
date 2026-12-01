import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../../src/generated/prisma/client';
import { testDatabaseUrl } from './test-database-url';

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: testDatabaseUrl() }),
});

/** Truncates every application table. Call between integration tests. */
export async function resetDb(): Promise<void> {
  const tables = await prisma.$queryRaw<{ tablename: string }[]>`
    SELECT tablename::text AS tablename FROM pg_tables
    WHERE schemaname = 'public' AND tablename <> '_prisma_migrations'
  `;
  if (tables.length === 0) return;
  const list = tables.map(({ tablename }) => `"${tablename}"`).join(', ');
  await prisma.$executeRawUnsafe(`TRUNCATE TABLE ${list} CASCADE`);
}

export async function disconnectDb(): Promise<void> {
  await prisma.$disconnect();
}

/** Gives a student an ACTIVE enrollment, so that booking lets them through. */
export async function enrollStudent(studentId: string): Promise<void> {
  await prisma.enrollment.create({
    data: { studentId, programName: 'Test program', status: 'ACTIVE' },
  });
}

/** Creates a student account, as provisioning outside the app would. */
export async function createStudentAccount(): Promise<string> {
  const { id } = await prisma.user.create({
    data: {
      email: `student-${Date.now()}-${Math.random()}@test.test`,
      passwordHash: 'not-used-in-tests',
      role: 'STUDENT',
      displayName: 'Test Student',
      timeZone: 'UTC',
    },
    select: { id: true },
  });
  return id;
}
