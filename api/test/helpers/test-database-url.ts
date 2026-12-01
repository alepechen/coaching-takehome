import 'dotenv/config';

/** Tests truncate tables, so refuse anything that is not a *_test database. */
export function testDatabaseUrl(): string {
  const url = process.env.TEST_DATABASE_URL;
  if (!url) {
    throw new Error('TEST_DATABASE_URL is not set (see api/.env.example)');
  }
  if (!new URL(url).pathname.endsWith('_test')) {
    throw new Error('TEST_DATABASE_URL must name a database ending in _test');
  }
  return url;
}
