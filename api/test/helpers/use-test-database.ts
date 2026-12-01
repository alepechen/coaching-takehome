// Runs before each integration test file, so the app under test uses booking_test.
import { testDatabaseUrl } from './test-database-url';

process.env.DATABASE_URL = testDatabaseUrl();
