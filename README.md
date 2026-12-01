# Coaching session booking

Students book 30- or 60-minute sessions with coaches, coaches publish their availability, and an enrollment team controls who may book. The backend is a NestJS modular monolith on Postgres; the frontend is a React app in `web/`.

## Install, run and test

Requires Node 20.19 or later (see `.nvmrc`) and Docker. Ports 3000, 5173 and 5432 must be free.

```sh
npm run setup   # install everything, start Postgres, migrate, seed (re-run it to reset the demo data)
npm run dev     # API on http://localhost:3000, web app on http://localhost:5173
npm test        # API tests (need the Postgres container), then web tests if those pass
```

Open the web app and sign in with a demo account. `web/` also works on its own (`npm run dev` and `npm test` inside it); the dev server expects the API on port 3000.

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

### Demo script

Run `npm run setup` first to get fresh data. If a coach has no times left this week, use "Next week".

1. **Noah** books a slot. It leaves the list, and shows up in "My sessions" and in the inbox.
2. **Noah** looks at the session about 3 hours away: "Cancel" is disabled, because it starts within 24 hours.
3. **Sofia** (suspended) tries to book and is refused.
4. **Inès** registers Emma in a program. **Emma** books.
5. **Maya** publishes a block that doesn't overlap her others, e.g. on a coming Saturday. **Noah** sees it in his time zone. He and Maya are both in Toronto, so also sign in as **Lucas** to see it in Paris time.

Also worth trying: Noah books a third upcoming session and then a fourth (refused), and Maya publishes a block that overlaps one of hers (refused).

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
| 12 | Cancelling a session creates a SESSION_CANCELLED notification for the student | integration |
| 13 | The same event delivered twice creates one notification | integration |
| 14 | A slot that has already started can't be booked | unit |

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
- Tests deliberately left out: login and role guards, input validation, range caps, past blocks, double cancel, a failing inbox write, reactivation and registration. Most were checked by hand during development.
- Frontend: error codes for validation and auth failures, with specific messages for them.
- Frontend tests for booking errors, cancellation, publishing, the inbox and enrollment, and end-to-end browser tests (Playwright).
- Publishing several blocks at once, or a clickable week grid for coach publishing.
- Live inbox updates (polling or server-sent events) and an unread badge.
- An httpOnly cookie session instead of `localStorage`.
- An accessibility audit and a responsive layout.
- Deployment, a cloud database, real SMS or email (excluded by the brief).

## Other technical choices

- **Node 20.19 or later** and plain npm; the root `package.json` only runs commands in `api/` and `web/` (its one dependency, `concurrently`, runs both dev servers); there are no npm workspaces.
- **NestJS 12**, built as CommonJS (Node 20.19 can `require()` Nest's ESM packages), tested with **Vitest 4**, like the web app. `api/vitest.config.mts` turns on decorator metadata in Vite's Oxc transform, because Nest's dependency injection needs it. Jest was dropped because its own module loader needs Node 24.9 or later to load Nest's ESM packages. ESLint and Prettier replace the template's oxlint.
- **Prisma 7.10.1** with the `pg` driver adapter. When this was set up, npm's `latest` tag for the Prisma CLI pointed to an 8.0 release candidate, so the latest stable release is pinned. The exclusion constraint is written by hand in a migration, because Prisma can't express it.
- **Postgres 17** in Docker, with a second `booking_test` database for integration tests.
- **class-validator** DTOs with Nest's global `ValidationPipe`; **@nestjs/jwt** for tokens; in `api/`, **Luxon** only in the seed script, to place blocks in each coach's working hours.
- `api/` imports types from `../contracts`, so the build output starts at `dist/api/src/main.js`.

## Frontend

React 19, TypeScript (`strict`) and Vite, with React Router for routes, TanStack Query for server state, Luxon for time zones, and Vitest with Testing Library for tests. Styling is minimal: no component library and no form library.

### Feature map

The frontend is split like the backend, so the parts expected to move (enrollment and notifications) are separate on both sides.

| Feature (`web/src/features/`) | Owns | Routes | Exposes (`index.ts`) | May import |
| --- | --- | --- | --- | --- |
| `identity` | Login, token, current user, coach and student directories | `/login` | `AuthProvider`, `useCurrentUser`, `useLogout`, `LoginPage`, `RequireRole`, `useCoaches`, `useStudents` | `shared` |
| `scheduling` | Slots, booking, my sessions, cancellation, coach publishing | `/student/book`, `/student/sessions`, `/coach/availability` | `BookPage`, `MySessionsPage`, `CoachAvailabilityPage` | `shared`, `identity` |
| `notifications` | Student inbox | `/student/inbox` | `InboxPage` | `shared`, `identity` |
| `enrollment` | Enrollment admin | `/admin/students` | `EnrollmentAdminPage` | `shared`, `identity` |

- `app/` is the composition root (providers, routes, landing page by role, layout). A feature is imported only through its `index.ts`, and `identity` is the only feature other features import. These rules are a convention; no lint rule enforces them.
- `shared/` holds the HTTP client (`http/`), the time helpers (`time/`) and the week navigation (`ui/`). The HTTP client adds the token and turns every error response into an `ApiError`. On a 401, except at login, it calls the handler that signs the user out and clears the query cache.
- In each feature, components call `hooks.ts`, which calls `api.ts`. An action invalidates only its own feature's queries. The inbox isn't told about bookings: it refetches when opened and when the window regains focus.
- In development, Vite proxies `/api` to the API, so the backend needs no CORS setup. `VITE_API_BASE` (see `web/.env.example`) defaults to `/api`.

### Shared contracts

The root `contracts/` folder holds the HTTP request and response types, with no runtime code. `api/` and `web/` both import it with `import type`, through the `@contracts` alias, so the web app has no hand-written copies of these types. A change to a type that breaks either side fails that side's type check (`npm run typecheck` in `api/` or `web/`). In `web/`, the dev server and the tests don't check types. Responses aren't validated at runtime.

### Time zones

- The API speaks UTC. The web app shows every time in the **profile** time zone of the signed-in user, returned at login, not the browser's.
- All date and time zone logic is in `web/src/shared/time/` as pure functions; components do no time arithmetic. `nowUtc()` is the only place that reads the clock.
- A week runs from local Monday 00:00 to the next, so it lasts 167 or 169 hours when the clocks change. Slots are grouped by the viewer's local day, which may differ from the UTC day.
- A coach types a date and time in their own zone, and the app converts them to UTC before publishing.

### Frontend tests

Six tests: the app renders; a wrong password shows an error; a regular week is 168 hours and the week in which DST ends is 169; Paris 9:00 in winter is 08:00 UTC; and a slot is grouped under the viewer's local day.

### Frontend technical choices

- ESLint and Prettier replace the oxlint setup that the Vite template now generates. TypeScript is 6.0, because `typescript-eslint` doesn't support the template's 7.0.
- React Router 7 and `concurrently` 9, because their newer major versions need Node 22 or later.

### Frontend assumptions

- Times are always shown in the user's profile time zone, not the browser's.
- Dates and times are shown in English with a 24-hour clock and no year, e.g. "Mon Dec 7, 9:00", whatever the browser's language.
- A week runs Monday 00:00 to Monday 00:00 in the viewer's time zone.
- Coaches publish only during business hours (08:00 to 18:00 local), so DST-skipped or repeated local times never come up. Only the start time is limited, though: a 60-minute block can start at 17:30 and end at 18:30.
- Coaches publish one block at a time. The publish form keeps its values after publishing.
- Booking and cancelling happen on one click, with no confirmation step.
- While one booking or cancellation is in flight, all the buttons of that kind are disabled.
- A suspended student finds out when they try to book; there is no endpoint that reports booking access.
- The frontend doesn't re-implement business rules. The cancel button uses the backend's `cancellable` flag from the last fetch, and the backend checks again when the student cancels. The publish form checks no rules (the browser only requires a date); the backend validates every block.
- The program name field must be filled in before the form submits. The backend does the actual validation.
- Apart from a wrong password, only domain errors get their own message. Other failures (validation, network, backend down) show a generic one. Cancelling has its own messages for `CANCELLATION_TOO_LATE` and `SESSION_NOT_ACTIVE`.
- Students also get "Book" and "My sessions" links in the header, next to the inbox link.
- Only students have an inbox. It refreshes when opened and when the window regains focus; there are no live updates.
- The token is stored in `localStorage`, so a refresh keeps you signed in. This is exposed to XSS; an httpOnly cookie is the next step.
- After a page refresh, the stored sign-in is trusted without asking the API. An expired token signs the user out on the first request that returns 401.
- Desktop only, minimal styling, no pagination.
- The test setup points `localStorage` at jsdom's storage, because Node 25 and later define an empty `localStorage` of their own that Vitest doesn't replace. The web tests pass on Node 20.19 and Node 26.
- Frontend tests live in `web/test/`, in folders that mirror `src/`, with shared helpers in `web/test/helpers/`.

## How I used AI

_To be written by the author._
