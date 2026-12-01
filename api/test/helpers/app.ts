import type { Role } from '@contracts';
import { INestApplication } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import { App } from 'supertest/types';
import { AppModule } from '../../src/app.module';
import type { TokenClaims } from '../../src/identity/application/token-claims';
import { CLOCK, FixedClock } from '../../src/shared/clock';

/** The real application, with the clock stopped at `now`. */
export async function createTestApp(now: Date): Promise<INestApplication<App>> {
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(CLOCK)
    .useValue(new FixedClock(now))
    .compile();
  const app = moduleRef.createNestApplication<INestApplication<App>>();
  await app.init();
  return app;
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
