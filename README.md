# Coaching session booking

## Run

Requires Node 26 (see `.nvmrc`) and Docker. Ports 3000 and 5432 must be free.

```sh
npm run setup   # install, start Postgres, migrate, seed
npm run dev     # API on http://localhost:3000
npm test        # unit and integration tests (needs the Postgres container)
```

## Assumptions

- Prisma is pinned to 7.10.1, the latest stable release. When this was set up, npm's `latest` tag for the `prisma` CLI pointed to an 8.0 release candidate.
- The NestJS app is CommonJS, so that it can be tested with Jest (Nest 12 defaults to ESM and Vitest). Jest needs `--experimental-vm-modules` to load Nest's ESM packages.
- ESLint replaces the oxlint setup that the Nest 12 template generates.
- `api/` imports types from `../contracts`, so the build output starts at `dist/api/src/main.js`.
- The root `package.json` only forwards to the sub-projects; there is no workspace tooling.
