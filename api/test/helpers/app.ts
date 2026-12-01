import type { Role } from '@contracts';
import { INestApplication } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import { App } from 'supertest/types';
import { AppModule } from '../../src/app.module';
import type { TokenClaims } from '../../src/identity/application/token-claims';
import { CLOCK, FixedClock } from '../../src/shared/clock';
import { PrismaService } from '../../src/shared/prisma.service';

/** The real application, with the clock stopped at `now`. */
export async function createTestApp(now: Date): Promise<INestApplication<App>> {
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(CLOCK)
    .useValue(new FixedClock(now))
    .compile();
  const app = moduleRef.createNestApplication<INestApplication<App>>();
  // Listening once lets tests send requests in parallel to one server.
  await app.listen(0);
  return app;
}

/**
 * Opens `size` database connections. On a cold pool, a booking can finish before
 * the next connection is open, so "parallel" requests would run one by one and a
 * missing lock would go unnoticed. Call this right before a concurrent burst.
 */
export async function warmUpPool(
  app: INestApplication,
  size: number,
): Promise<void> {
  const prisma = app.get(PrismaService, { strict: false });
  // Overlapping queries can't share a connection.
  await Promise.all(
    Array.from(
      { length: size },
      () => prisma.$executeRaw`SELECT pg_sleep(0.1)`,
    ),
  );
}

/** An `Authorization` header for a user, without going through login. */
export async function bearer(
  app: INestApplication,
  userId: string,
  role: Role,
): Promise<string> {
  const claims: TokenClaims = { sub: userId, role, timeZone: 'UTC' };
  const token = await app.get(JwtService, { strict: false }).signAsync(claims);
  return `Bearer ${token}`;
}
