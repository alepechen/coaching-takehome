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
- Passwords are hashed with bcrypt (`bcryptjs`, so there is no native build step).
- Emails are stored in lowercase, and login lowercases what was typed.
- The access token carries the user's id, role and time zone, so guards need no database lookup. A change to an account takes effect at the next login, and a token stays valid for up to 8 hours.
- Client errors raised by the framework that have no code in the contract (e.g. a request body that is too large) are reported as 400 `VALIDATION_FAILED`.
- Timestamps sent to the API must look like `YYYY-MM-DDTHH:mm`, with optional seconds and up to three decimals, followed by `Z` or `±HH:mm`. In a query string, a `+` must be encoded as `%2B`.
- Listing availability or open slots over `[from, to)` returns the blocks that *start* in that range.
- The `session` table was created along with `availability_block`, because the `booked` flag and the open-slots list depend on it.

## Frontend assumptions

- After a page refresh, the stored sign-in is trusted without asking the API. An expired token signs the user out on the first request that returns 401.
- Dates and times are shown in English with a 24-hour clock and no year, e.g. "Mon Dec 7, 9:00", whatever the browser's language.
- Students also get "Book" and "My sessions" links in the header, next to the inbox link.
- Cancelling has its own messages for `CANCELLATION_TOO_LATE` and `SESSION_NOT_ACTIVE`; any other cancellation error shows the generic one.
- While one booking or cancellation is in flight, all the buttons of that kind are disabled.
- Only the start time is limited to business hours: a 60-minute block can start at 17:30 and end at 18:30. The publish form keeps its values after publishing.
- A booking waits at most 4 seconds for each of its two locks, then gets a 503 `BUSY`. This uses Postgres's `lock_timeout`, because Prisma's transaction timeout (10 s) can't interrupt a statement that is already waiting for a lock.
- Each module groups its use cases into a few service classes (`services/`), and has one Prisma-backed repository class per area in `repositories/`. Only repositories use Prisma; there are no repository interfaces, since each has a single implementation and tests run against a real Postgres. Business rules stay in pure functions in `domain/`. Tests live in `api/test/unit` and `api/test/integration`.
- Notifications are delivered in-process and at-most-once: scheduling calls the `SessionEvents` port after its transaction commits, and a failed inbox write is logged, not retried. The next step is a transactional outbox written inside the booking transaction.
- The inbox stores a structured payload (session id, coach id, UTC times), not a sentence; the client formats it in the viewer's time zone. The unique `event_id` makes a replayed event a no-op.
- `NotifyOnSessionEvents` doesn't import scheduling's port interface: notifications may only import `scheduling/contracts`. TypeScript checks that it fits the port where `AppModule` binds it.
- Enrollment registers existing student accounts only. To answer "does this student account exist?" (404 otherwise), enrollment owns a `StudentDirectory` port, which identity answers with `IdentityStudentDirectory`. `AppModule` binds the two, so neither module imports the other. Identity exports this one adapter besides its guards and decorators.
- A student with no enrollment can't book, the same as a suspended one.
- Suspending an already suspended student, or reactivating an active one, returns the enrollment unchanged, including its `updatedAt`. `GET /enrollment/students` is ordered by student id.
- `programName` must be a non-empty string of at most 200 characters.
- Integration tests enroll their students directly in the database, so booking goes through the real enrollment check.
- The program name field must be filled in before the form submits. The backend does the actual validation.
