import { defineConfig } from 'vitest/config';

// NestJS's dependency injection reads constructor types from decorator
// metadata, so Vite's Oxc transform must emit it (as `emitDecoratorMetadata`
// does for tsc).
const oxc = { decorator: { legacy: true, emitDecoratorMetadata: true } };

export default defineConfig({
  oxc,
  test: {
    projects: [
      {
        oxc,
        test: {
          name: 'unit',
          globals: true,
          environment: 'node',
          include: ['test/unit/**/*.spec.ts'],
        },
      },
      {
        oxc,
        test: {
          name: 'integration',
          globals: true,
          environment: 'node',
          include: ['test/integration/**/*.int-spec.ts'],
          globalSetup: ['test/helpers/global-setup.ts'],
          setupFiles: ['test/helpers/use-test-database.ts'],
          // The files share one test database, so they run one at a time.
          fileParallelism: false,
        },
      },
    ],
  },
});
