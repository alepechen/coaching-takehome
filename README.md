# Coaching session booking

Students book 30- or 60-minute sessions with coaches, coaches publish their availability, and an enrollment team controls who may book. The backend is a NestJS modular monolith on Postgres; the frontend is a React app in `web/`.

## Install, run and test

Requires Node 26 (see `.nvmrc`) and Docker. Ports 3000 and 5432 must be free.

```sh
npm run setup   # install, start Postgres, migrate, seed (re-run it to reset the demo data)
npm run dev     # API on http://localhost:3000
npm test        # unit and integration tests (needs the Postgres container)
```

The frontend is started and tested from `web/` (`npm run dev`, `npm test`).

## Demo accounts

Every account uses the password `demo-password`. Emails use `example.com`, a domain reserved for examples.

| Role | Name | Email | Time zone | Enrollment |
| --- | --- | --- | --- | --- |
| Coach | Maya Chen | maya.chen@example.com | America/Toronto | |
| Coach | Liam Tremblay | liam.tremblay@example.com | America/Vancouver | |
| Coach | Camille Dubois | camille.dubois@example.com | Europe/Paris | |
| Student | Noah Patel | noah.patel@example.com | America/Toronto | ACTIVE |
| Student | Sofia Martin | sofia.martin@example.com | America/Vancouver | SUSPENDED |
| Student | Lucas Bernard | lucas.bernard@example.com | Europe/Paris | ACTIVE |
| Student | Emma Roy | emma.roy@example.com | America/Toronto | none (to demo registration) |
| Enrollment admin | Inès Gagnon | ines.gagnon@example.com | America/Toronto | |

The seed is computed from the moment it runs. Each coach has weekday blocks for the next 14 days in their local working hours (09:00–17:00), mixing 30 and 60 minutes. It also books three sessions:

- **Noah:** one session about 3 hours away (he can't cancel it) and one several days away (he can). With two upcoming sessions, he can book one more before hitting the limit of 3.
- **Sofia:** one session several days away. She is suspended, so she can see and cancel it but can't book.

Things to try: Noah cancels the session within 24 hours (refused), books a third session and then a fourth (refused). Sofia tries to book (refused). Inès registers Emma, and Emma books. Maya publishes a block that overlaps one of hers (refused).

## Module map

| Module | Owns | Exposes | May import |
| --- | --- | --- | --- |
| `identity` | Users, password login, JWT, roles, coach and student directories | Auth guards, `@CurrentUser()`, `@Roles()`, `GET /me`, `GET /coaches`, `GET /students`, the `IdentityStudentDirectory` adapter | `shared` |
| `scheduling` | Availability blocks, sessions, every booking rule | Its HTTP API, the `StudentAccess` and `SessionEvents` ports, event types in `scheduling/contracts/` | `shared`, identity's decorators |
| `notifications` | In-app inbox | `NotifyOnSessionEvents` (fits `SessionEvents`), `GET /me/notifications` | `shared`, `scheduling/contracts` (types only) |
| `enrollment` | Enrollment of existing student accounts: ACTIVE or SUSPENDED | `EnrollmentStudentAccess` (fits `StudentAccess`), the `StudentDirectory` port, admin endpoints | `shared`, identity's decorators |

Availability and sessions share one module because "one booking per block" is a single consistency boundary. The two areas the business expects to move, enrollment and notifications, sit behind ports that scheduling owns:

| Port | Owned by | Asked when | Adapter |
| --- | --- | --- | --- |
| `StudentAccess.canBook(studentId)` | scheduling | Before every booking, outside the transaction | `EnrollmentStudentAccess`: true only for an ACTIVE enrollment |
| `SessionEvents.sessionBooked / sessionCancelled` | scheduling | After a booking or cancellation commits | `NotifyOnSessionEvents`: writes to the student's inbox |
| `StudentDirectory.isStudent(userId)` | enrollment | When registering a student | `IdentityStudentDirectory` |

`api/src/app.module.ts` is the composition root: it is the only place that binds ports to adapters, so moving enrollment or messaging out of the app later changes only that file and the adapter. There are no foreign keys or joins across modules; the frontend joins ids with `GET /coaches` and `GET /students`.

Inside each module, `domain/` holds the business rules as pure functions, `services/` the use cases, `repositories/` the only code that uses Prisma, `http/` the controllers and DTOs, and `adapters/` the classes that answer another module's port. The HTTP request and response types live in the root `contracts/` folder and are shared with `web/`.

### How the concurrency rules hold

- **One student per slot:** a booking locks the block row (`SELECT ... FOR UPDATE`), then checks for a BOOKED session.
- **At most 3 upcoming sessions:** a booking first takes an advisory lock on the student, so two bookings by one student run one after the other and the second one sees the first in its count.
- **No overlapping availability:** a Postgres exclusion constraint on `(coach_id, tstzrange(starts_at, ends_at))`.

Integration tests send 10 bookings at once against a real Postgres. Each of the two concurrency tests fails when its lock is removed.

## Tests

| # | Test | Kind |
| --- | --- | --- |
| 1 | `GET /health` responds | integration |
| 2 | A block must be 30 or 60 minutes and start on :00 or :30 (table-driven) | unit |
| 3 | Overlapping blocks in one request are rejected; back-to-back blocks are accepted | unit |
| 4 | Publishing a block that overlaps an existing one returns 409 | integration |
| 5 | Cancelling exactly 24h before is allowed; at 23h59m it is not | unit |
| 6 | A fourth upcoming session is rejected | unit |
| 7 | Ten students book the same slot at once: exactly one succeeds, the rest get 409 | integration |
| 8 | A student with 2 upcoming sessions books 3 slots at once: exactly one succeeds | integration |
| 9 | Cancelling a session reopens the slot for another student | integration |
| 10 | Booking creates a SESSION_BOOKED notification for the student | integration |
| 11 | A suspended student gets 403 when booking but can still list and cancel sessions | integration |

Unit tests are in `api/test/unit`; integration tests are in `api/test/integration` and run against the `booking_test` database, with the clock fixed.

## Assumptions

### Business rules

- One availability block is one bookable session of 30 or 60 minutes. Blocks start on :00 or :30. This works in UTC because Toronto, Vancouver and Paris all have whole-hour offsets.
- Coaches never publish in the past. Editing or deleting blocks is out of scope for V1.
- A student may book any coach; program-to-coach assignment isn't modeled.
- A student may hold overlapping sessions with different coaches; this isn't checked.
- A slot starting less than 24 hours from now can be booked, but can't then be cancelled.
- Students can cancel until exactly 24 hours before the start (inclusive). Only students cancel.
- "Upcoming" means booked and starting after now, so past sessions drop out of the limit of 3 by themselves.
- Suspended students can view and cancel their sessions, but can't book. Suspension keeps existing sessions.
- A student with no enrollment can't book, the same as a suspended one.
- A suspension that lands while a booking is in progress may let that one booking through.
- Student accounts are provisioned outside the app (seeded for the demo). Enrollment registers an existing account in a program; it doesn't create logins.
- Suspending an already suspended student, or reactivating an active one, returns the enrollment unchanged, including its `updatedAt`.
- Only the student is notified, on booking and cancellation.

### API and data

- The backend works in UTC only. The client turns "this week in my time zone" into a UTC range, using the user's profile time zone.
- Timestamps sent to the API must look like `YYYY-MM-DDTHH:mm`, with optional seconds and up to three decimals, followed by `Z` or `±HH:mm`. In a query string, a `+` must be encoded as `%2B`.
- Listing availability or open slots over `[from, to)` returns the blocks that *start* in that range. The range is at most 8 days, which covers one local week in any time zone.
- All bookings go through the booking service, which locks the block row; that lock is what prevents double booking.
- A booking waits at most 4 seconds for each of its two locks, then gets a 503 `BUSY`. This uses Postgres's `lock_timeout`, because Prisma's transaction timeout (10 s) can't interrupt a statement that is already waiting for a lock.
- The inbox stores a structured payload (session id, coach id, UTC times), not a sentence; the client formats it in the viewer's time zone. The unique `event_id` makes a replayed event a no-op.
- `GET /enrollment/students` is ordered by student id. `programName` must be a non-empty string of at most 200 characters.
- Client errors raised by the framework that have no code in the contract (e.g. a request body that is too large) are reported as 400 `VALIDATION_FAILED`.

### Auth

- Auth is a simple JWT with seeded accounts: no registration, refresh tokens or password reset.
- Passwords are hashed with bcrypt (`bcryptjs`, so there is no native build step). Emails are stored in lowercase, and login lowercases what was typed.
- The access token carries the user's id, role and time zone, so guards need no database lookup. A change to an account takes effect at the next login, and a token stays valid for up to 8 hours.

### Code structure

- Each module groups its use cases into a few service classes (`services/`) and has one Prisma-backed repository class per area (`repositories/`). There are no repository interfaces, since each has a single implementation and tests run against a real Postgres.
- Adapters don't import the port they fit (`NotifyOnSessionEvents` may only import `scheduling/contracts`). TypeScript checks the shape where `AppModule` binds them.
- Enrollment checks that an account exists and is a student through its own `StudentDirectory` port, which identity answers. Identity exports this one adapter besides its guards and decorators.
- Integration tests enroll their students directly in the database, so booking goes through the real enrollment check.

### Seed

- The session Noah can't cancel starts about 3 hours after the seed runs, whatever the local time, so it can fall outside Maya's working hours. Run `npm run setup` again to move it.
- Seeded sessions are inserted directly, so they have no inbox entries.

## Trade-offs

- **In-process events, at-most-once.** Scheduling calls `SessionEvents` after its transaction commits. A failed inbox write is logged, and the booking still succeeds. That keeps scheduling independent of notifications, but a crash between the commit and the write loses a notification. A transactional outbox would fix this.
- **Row lock and advisory lock instead of a unique index.** The locks express both rules (one booking per slot, at most 3 per student) in one place, and return clean domain errors. The cost is that a booking written outside the booking service isn't protected. A partial unique index on `session (block_id) WHERE status = 'BOOKED'` would be a database-level safety net.
- **UTC-only backend.** The backend has no time zone logic; the client works out local weeks and formats times. This keeps every rule simple and testable, but means each client must handle time zones correctly (the frontend tests its week ranges, DST included).
- **Ports bound by shape.** Adapters don't import the interfaces they fit, which keeps module imports strict, at the price of the check happening only in `AppModule`.

## What's next

- A transactional outbox for reliable event delivery.
- A partial unique index on `session (block_id) WHERE status = 'BOOKED'` as a database-level safety net.
- Account creation, invitations and password reset.
- Coach-initiated cancellation, rescheduling and session reminders.
- Coach notifications; SMS and email channels.
- A coach view of booked sessions with student names.
- Editing or deleting availability blocks.
- Enforcing module boundaries with `dependency-cruiser` or `eslint-plugin-boundaries`.
- OpenAPI docs, pagination and rate limiting.
- Tests deliberately left out: login and role guards, input validation, range caps, past blocks, double cancel, cancellation notifications, a failing inbox write, event replay, reactivation and registration. Most were checked by hand during development.
- Deployment, a cloud database, real SMS or email (excluded by the brief).

## Other technical choices

- **Node 26** (current LTS) and plain npm; the root `package.json` only forwards to `api/`.
- **NestJS 12**, built as CommonJS so that it can be tested with **Jest 30** (Nest 12 defaults to ESM and Vitest). Jest needs `--experimental-vm-modules` to load Nest's ESM packages. ESLint and Prettier replace the template's oxlint.
- **Prisma 7.10.1** with the `pg` driver adapter. When this was set up, npm's `latest` tag for the Prisma CLI pointed to an 8.0 release candidate, so the latest stable release is pinned. The exclusion constraint is written by hand in a migration, because Prisma can't express it.
- **Postgres 17** in Docker, with a second `booking_test` database for integration tests.
- **class-validator** DTOs with Nest's global `ValidationPipe`; **@nestjs/jwt** for tokens; **Luxon** only in the seed script, to place blocks in each coach's working hours.
- `api/` imports types from `../contracts`, so the build output starts at `dist/api/src/main.js`.

## Frontend assumptions

- After a page refresh, the stored sign-in is trusted without asking the API. An expired token signs the user out on the first request that returns 401.
- Dates and times are shown in English with a 24-hour clock and no year, e.g. "Mon Dec 7, 9:00", whatever the browser's language.
- Students also get "Book" and "My sessions" links in the header, next to the inbox link.
- Cancelling has its own messages for `CANCELLATION_TOO_LATE` and `SESSION_NOT_ACTIVE`; any other cancellation error shows the generic one.
- While one booking or cancellation is in flight, all the buttons of that kind are disabled.
- Only the start time is limited to business hours: a 60-minute block can start at 17:30 and end at 18:30. The publish form keeps its values after publishing.
- The program name field must be filled in before the form submits. The backend does the actual validation.

## How I used AI

_To be written by the author._
