# Coaching session booking

Students book 30- or 60-minute sessions with coaches, coaches publish their availability, and an enrollment team controls who may book. The backend is a NestJS modular monolith on Postgres; the frontend is a React app in `web/`.

## Install, run and test

Requires Node 20.19 or later (see `.nvmrc`) and Docker. Ports 3000, 5173 and 5432 must be free.

```sh
npm run setup   # install everything, start Postgres, migrate, seed (re-run it to reset the demo data)
npm run dev     # API on http://localhost:3000, web app on http://localhost:5173
npm test        # API tests (Postgres container must be running), then web tests if those pass
```

`npm run setup` leaves the Postgres container running; after a reboot, start it again with `docker compose up -d`.

Open the web app and sign in with a demo account. `web/` also works on its own (`npm run dev` and `npm test` inside it); the dev server expects the API on port 3000.

## Demo accounts

Every account uses the password `demo-password`. Emails use `example.com`, a domain reserved for examples.

| Role             | Name           | Email                      | Time zone         | Enrollment                  |
| ---------------- | -------------- | -------------------------- | ----------------- | --------------------------- |
| Coach            | Maya Chen      | maya.chen@example.com      | America/Toronto   |                             |
| Coach            | Liam Tremblay  | liam.tremblay@example.com  | America/Vancouver |                             |
| Coach            | Camille Dubois | camille.dubois@example.com | Europe/Paris      |                             |
| Student          | Noah Patel     | noah.patel@example.com     | America/Toronto   | ACTIVE                      |
| Student          | Sofia Martin   | sofia.martin@example.com   | America/Vancouver | SUSPENDED                   |
| Student          | Lucas Bernard  | lucas.bernard@example.com  | Europe/Paris      | ACTIVE                      |
| Student          | Emma Roy       | emma.roy@example.com       | America/Toronto   | none (to demo registration) |
| Enrollment admin | Inès Gagnon    | ines.gagnon@example.com    | America/Toronto   |                             |

The seed is computed from the moment it runs. Each coach has weekday blocks for the next 14 days in their local working hours (09:00–17:00), mixing 30 and 60 minutes. It also books three sessions:

- **Noah:** one session about 3 hours away (he can't cancel it) and one several days away (he can). With two upcoming sessions, he can book one more before hitting the limit of 3.
- **Sofia:** one session several days away. She is suspended, so she can see and cancel it but can't book.

Noah's session that starts in about 3 hours is placed 3 hours after the seed runs, whatever the local time, so it can fall outside Maya's working hours or on a weekend. Run `npm run setup` again to move it. Seeded sessions are inserted directly, so they have no inbox entries.

### Demo script

Run `npm run setup` first to get fresh data. If a coach has no times left this week, use "Next week".

1. **Noah** books a slot. It leaves the list, and shows up in "My sessions" and in the inbox.
2. **Noah** looks at the session about 3 hours away: "Cancel" is disabled, because it starts within 24 hours.
3. **Sofia** (suspended) tries to book and is refused.
4. **Inès** registers Emma in a program. **Emma** books.
5. **Maya** publishes a block that doesn't overlap her others, e.g. on a coming Saturday. **Noah** sees it in his time zone. He and Maya are both in Toronto, so also sign in as **Lucas** to see it in Paris time.

Also worth trying: Noah books a third upcoming session and then a fourth (refused), and Maya publishes a block that overlaps one of hers (refused).

## Module map

The backend is a single NestJS app on one Postgres 17 database, accessed through Prisma. Postgres runs in Docker (`docker-compose.yml`). The container also creates a second `booking_test` database for the integration tests. The app has four modules, and each one owns its own tables.

**identity** handles users, password login, JWTs and roles. It also provides the coach and student directories. Other modules use its auth guards and the `@CurrentUser()` and `@Roles()` decorators. It serves `GET /me`, `GET /coaches` and `GET /students`.

**scheduling** is the core module. It owns availability blocks, sessions and every booking rule. Availability and sessions live together because "one booking per block" has to be enforced in a single place. Scheduling doesn't depend on the other feature modules directly. Instead it defines two interfaces (ports) that they implement:

- **`StudentAccess`**: before each booking, scheduling asks whether the student is allowed to book. The enrollment module answers, and says yes only for an ACTIVE enrollment.
- **`SessionEvents`**: after a booking or cancellation is saved, scheduling announces it. The notifications module listens and writes a message to the student's inbox.

**enrollment** tracks whether an existing student account is ACTIVE or SUSPENDED and provides the admin endpoints for that. When an admin registers a student, enrollment checks that the user exists and is a student through a port it owns, `StudentDirectory`. Identity implements it (`IdentityStudentDirectory`).

**notifications** is the in-app inbox, read through `GET /me/notifications`. The only thing it imports from scheduling is the event types in `scheduling/contracts`.

Enrollment and notifications are the parts the business expects to change most. Putting them behind ports means scheduling stays the same when they change.

`api/src/app.module.ts` is the composition root: it is the only place that binds ports to adapters, so moving enrollment or messaging out of the app later changes only that file and the adapter. There are no foreign keys or joins across modules. Responses carry only coach and student ids, and the frontend turns them into names with `GET /coaches` and `GET /students`.

Inside each module, `domain/` holds the business rules as pure functions, `services/` the use cases, `repositories/` the only code that uses Prisma, `http/` the controllers and DTOs, and `adapters/` the classes that answer another module's port. The HTTP request and response types live in the root `contracts/` folder. `api/` and `web/` both import them with `import type` through the `@contracts` alias, so a breaking change fails the type check on either side.

The frontend mirrors this split. `web/src/features/` has `identity`, `scheduling`, `enrollment` and `notifications`, and each one is imported only through its `index.ts`. `web/src/shared/` holds the HTTP client and the time zone helpers, and `app/` wires up routes and providers. In development, Vite proxies `/api` to the API, so the API needs no CORS setup.

### How the concurrency rules hold

- **One booking per slot:** a booking locks the block row (`SELECT ... FOR UPDATE`), then checks for a BOOKED session.
- **At most 3 upcoming sessions:** a booking first takes an advisory lock on the student, so two bookings by one student run one after the other and the second one sees the first in its count.
- **No overlapping availability:** a Postgres exclusion constraint on `(coach_id, tstzrange(starts_at, ends_at))`, written by hand in a migration because Prisma can't express it.

Integration tests send 10 bookings at once against a real Postgres. Each of the two concurrency tests fails when its lock is removed.

## Tests

- **API unit tests** (`api/test/unit`) cover the pure rules: block length and alignment, overlaps within one request, the 24-hour cancellation cutoff, the limit of 3, and booking a slot that has already started.
- **API integration tests** (`api/test/integration`) run against the `booking_test` database with a fixed clock. They cover concurrent booking, overlapping publishing (409), cancellation reopening a slot, suspended students, and notifications, including a replayed event.
- **Web tests** (`web/test`) check that the app renders, a wrong password, week ranges across DST, and grouping slots by the viewer's local day.

## Assumptions

### Business rules

- One availability block is one bookable session of 30 or 60 minutes. Blocks start on :00 or :30. This is checked in UTC, which works because Toronto, Vancouver and Paris all have whole-hour offsets.
- Coaches never publish in the past. Editing or deleting blocks is out of scope.
- A student may book any coach; program-to-coach assignment isn't modeled.
- A student may hold overlapping sessions with different coaches; this isn't checked.
- A slot starting less than 24 hours from now can be booked, but can't then be cancelled.
- Students can cancel until exactly 24 hours before the start (inclusive). Only students cancel.
- "Upcoming" means booked and starting after now, so past sessions drop out of the limit of 3 by themselves.
- Suspended students can view and cancel their sessions, but can't book. Suspension keeps existing sessions.
- A student with no enrollment can't book, the same as a suspended one.
- A suspension that lands while a booking is in progress may let that one booking through, because `StudentAccess` is asked before the booking transaction starts.
- Student accounts are provisioned outside the app (seeded for the demo). Enrollment registers an existing account in a program; it doesn't create logins.
- Suspending an already suspended student, or reactivating an active one, returns the enrollment unchanged, including its `updatedAt`.
- Only the student is notified, on booking and cancellation.

### API and data

- The backend works in UTC only. The client turns "this week in my time zone" into a UTC range.
- Listing availability or open slots over `[from, to)` returns the blocks that _start_ in that range. The range is at most 8 days, which covers one local week in any time zone.
- A booking waits at most 4 seconds for each of its two locks, then gets a 503 `BUSY` (through Postgres's `lock_timeout`).
- The inbox stores a structured payload (session id, coach id, UTC times), and the client formats it. A unique `event_id` makes a replayed event a no-op.

### Auth

- Auth is a simple JWT with seeded accounts: no registration, refresh tokens or password reset.
- Passwords are hashed with bcrypt (`bcryptjs`, so there is no native build step). Emails are stored in lowercase, and login lowercases what was typed.
- The access token carries the user's id, role and time zone, so guards need no database lookup. A change to an account takes effect at the next login, and a token stays valid for up to 8 hours.

### Frontend assumptions

- Times are always shown in the user's profile time zone, not the browser's.
- Dates and times are shown in English with a 24-hour clock and no year, e.g. "Mon Dec 7, 9:00", whatever the browser's language.
- A week runs Monday 00:00 to Monday 00:00 in the viewer's time zone.
- Coaches publish only during business hours (08:00 to 18:00 local), so DST-skipped or repeated local times never come up. Only the start time is limited, though: a 60-minute block can start at 17:30 and end at 18:30.
- Coaches publish one block at a time. The publish form keeps its values after publishing.
- Booking and cancelling happen on one click, with no confirmation step.
- The frontend doesn't re-implement business rules. The cancel button uses the backend's `cancellable` flag, and the backend checks again on cancel. A suspended student finds out when they try to book.
- While one booking or cancellation is in flight, all the buttons of that kind are disabled.
- The program name field must be filled in before the form submits. The backend does the actual validation.
- Apart from a wrong password, only domain errors get their own message. Other failures (validation, network, backend down) show a generic one. Cancelling has its own messages for `CANCELLATION_TOO_LATE` and `SESSION_NOT_ACTIVE`.
- Only students have an inbox. It refreshes when opened and when the window regains focus; there are no live updates.
- The token is stored in `localStorage`, so a refresh keeps you signed in. This is exposed to XSS; an httpOnly cookie is the next step.

## Trade-offs

- **In-process events, at-most-once.** Scheduling calls `SessionEvents` after its transaction commits. A failed inbox write is logged, and the booking still succeeds. That keeps scheduling independent of notifications, but a crash between the commit and the write loses a notification. A transactional outbox would fix this.
- **Row lock and advisory lock instead of a unique index.** The locks enforce both rules (one booking per slot, at most 3 per student) in one place and return clean domain errors. The cost is that a booking written outside the booking service isn't protected.
- **UTC-only backend.** The backend has no time zone logic; the client works out local weeks and formats times. This keeps every rule simple and testable, but means each client must handle time zones correctly (the frontend tests its week ranges, DST included).
- **Ports bound by shape.** Adapters don't import the interfaces they fit, which keeps module imports strict, at the price of the check happening only in `AppModule`.

### What I chose not to do

- Deployment, a cloud database, and real SMS or email (excluded by the brief).
- Some tests: login and role guards, input validation, range caps, past blocks, double cancel, a failing inbox write, reactivation and registration. Most were checked by hand.
- Frontend tests beyond the core time zone logic, and end-to-end browser tests.
- OpenAPI docs, pagination, rate limiting, an accessibility audit and a responsive layout.

## Other technical choices

- **Node 20.19 or later, plain npm.** The root `package.json` only runs commands in `api/` and `web/`; there are no npm workspaces. React Router 7 and `concurrently` 9 are used because their next major versions need Node 22.
- **Backend: NestJS 12.** Its modules and dependency injection fit the module map above: each business area is its own module, and `AppModule` is the one place that connects a port to its adapter. Guards and decorators handle authentication and roles, and class-validator DTOs check request bodies.
- **ORM: Prisma 7.10.1** with the `pg` driver adapter, for typed queries and migrations. It is pinned because npm's `latest` tag pointed to an 8.0 release candidate.
- **Database: Postgres 17 in Docker.** The booking rules depend on what Postgres provides: row locks (`SELECT ... FOR UPDATE`), advisory locks, `lock_timeout`, and exclusion constraints on time ranges. Docker gives one command to start it, and a second `booking_test` database lets the integration tests run against the real thing.
- **Frontend: React 19 + Vite**, with React Router for pages, TanStack Query for server state, and Luxon for time zones. Styling is one plain stylesheet, with no component, CSS or form library.
- **TypeScript 6** (`typescript-eslint` doesn't support 7 yet), with ESLint and Prettier.

## What's next

- A transactional outbox for reliable event delivery.
- A partial unique index on `session (block_id) WHERE status = 'BOOKED'` as a database-level safety net behind the row lock.
- Enforcing module boundaries with `dependency-cruiser` or `eslint-plugin-boundaries`, in `api/` and `web/`.
- End-to-end browser tests (Playwright).
- Account creation, invitations and password reset.
- Coach-initiated cancellation, rescheduling and session reminders.
- Coach notifications; SMS and email channels.
- A coach view of booked sessions with student names.
- Editing or deleting availability blocks.
- Live inbox updates (polling or server-sent events) and an unread badge.
- An httpOnly cookie session instead of `localStorage`.

## How I used AI

I used Claude Code for planning, coding and testing. First I turned the brief into a contracts spec, then into backend and frontend plans with engineering rules the assistant had to follow on every task. I planned the tests up front against the acceptance criteria, and the concurrency rules are tested against a real Postgres, with each lock test checked to fail when its lock is removed.
