# Coaching session booking

Students book 30- or 60-minute sessions with coaches, coaches publish their availability, and an enrollment team controls who may book. The backend is a NestJS modular monolith on Postgres; the frontend is a React app in `web/`.

## Install, run and test

Requires Docker. Ports 3000, 5173 and 5432 must be free.

```sh
npm run setup   # install everything, start Postgres, migrate, seed (re-run it to reset the demo data)
npm run dev     # API on http://localhost:3000, web app on http://localhost:5173
npm test        # API tests (need the Postgres container), then web tests if those pass
```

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

### Demo script

Run `npm run setup` first to get fresh data. If a coach has no times left this week, use "Next week".

1. **Noah** books a slot. It leaves the list, and shows up in "My sessions" and in the inbox.
2. **Noah** looks at the session about 3 hours away: "Cancel" is disabled, because it starts within 24 hours.
3. **Sofia** (suspended) tries to book and is refused.
4. **Inès** registers Emma in a program. **Emma** books.
5. **Maya** publishes a block that doesn't overlap her others, e.g. on a coming Saturday. **Noah** sees it in his time zone. He and Maya are both in Toronto, so also sign in as **Lucas** to see it in Paris time.

## Module map

The backend is a single NestJS app on one Postgres 17 database, accessed through Prisma. Postgres runs in Docker (`docker-compose.yml`). The container also creates a second `booking_test` database for the integration tests. The app has four modules, and each one owns its own tables.

**identity** handles users, password login, JWTs and roles. It also provides the coach and student directories. Other modules use its auth guards and the `@CurrentUser()` and `@Roles()` decorators. It serves `GET /me`, `GET /coaches` and `GET /students`.

**scheduling** is the core module. It owns availability blocks, sessions and every booking rule. Availability and sessions live together because "one booking per block" has to be enforced in a single place. Scheduling doesn't depend on the other feature modules directly. Instead it defines two interfaces (ports) that they implement:

- **`StudentAccess`**: before each booking, scheduling asks whether the student is allowed to book. The enrollment module answers, and says yes only for an ACTIVE enrollment.
- **`SessionEvents`**: after a booking or cancellation is saved, scheduling announces it. The notifications module listens and writes a message to the student's inbox.

**enrollment** tracks whether an existing student account is ACTIVE or SUSPENDED and provides the admin endpoints for that. When an admin registers a student, enrollment asks identity to confirm the user really is a student, through its own small port, `StudentDirectory`.

**notifications** is the in-app inbox, read through `GET /me/notifications`. It only knows the event types that scheduling publishes.

Enrollment and notifications are the parts the business expects to change most. Putting them behind ports means scheduling stays the same when they change.

`api/src/app.module.ts` is the composition root: it is the only place that binds ports to adapters, so moving enrollment or messaging out of the app later changes only that file and the adapter. There are no foreign keys or joins across modules; the frontend joins ids with `GET /coaches` and `GET /students`.

Inside each module, `domain/` holds the business rules as pure functions, `services/` the use cases, `repositories/` the only code that uses Prisma, `http/` the controllers and DTOs, and `adapters/` the classes that answer another module's port. The HTTP request and response types live in the root `contracts/` folder and are shared with `web/`.

## Other technical choices

- **Backend: NestJS 12.** Its modules and dependency injection fit the module map above: each business area is its own module, and `AppModule` is the one place that connects a port to its adapter. Guards and decorators handle authentication and roles, and class-validator DTOs check request bodies.
- **ORM: Prisma 7** with the `pg` driver adapter, for typed queries and migrations.
- **Database: Postgres 17 in Docker.** The booking rules depend on what Postgres provides: row locks (`SELECT ... FOR UPDATE`), advisory locks, `lock_timeout`, and exclusion constraints on time ranges. Docker gives one command to start it, and a second `booking_test` database lets the integration tests run against the real thing.
- **Frontend: React 19 + Vite**, with React Router for pages, TanStack Query for server state, and Luxon for time zones. Styling is one plain stylesheet, with no component, CSS or form library.

### How the concurrency rules hold

- **One student per slot:** a booking locks the block row (`SELECT ... FOR UPDATE`), then checks for a BOOKED session.
- **At most 3 upcoming sessions:** a booking first takes an advisory lock on the student, so two bookings by one student run one after the other and the second one sees the first in its count.
- **No overlapping availability:** a Postgres exclusion constraint on `(coach_id, tstzrange(starts_at, ends_at))`.

## Assumptions

### Business rules

- One availability block is one bookable session of 30 or 60 minutes. Blocks start on :00 or :30.
- Coaches never publish in the past. Editing or deleting blocks is out of scope.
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
- While one booking or cancellation is in flight, all the buttons of that kind are disabled.
- The program name field must be filled in before the form submits. The backend does the actual validation.
- Apart from a wrong password, only domain errors get their own message. Other failures (validation, network, backend down) show a generic one. Cancelling has its own messages for `CANCELLATION_TOO_LATE` and `SESSION_NOT_ACTIVE`.
- Only students have an inbox. It refreshes when opened and when the window regains focus; there are no live updates.
- The token is stored in `localStorage`, so a refresh keeps signed in. This is exposed to XSS; an httpOnly cookie is the next step.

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
- Live inbox updates (polling or server-sent events) and an unread badge.
- An httpOnly cookie session instead of `localStorage`.

## How I used AI

I used Claude Code for planning, coding and testing, the brief was turned into a contracts spec, and a plan with engineering rules the assistant had to follow on every task. The tests were planned up front against the acceptance criteria and the concurrency rules tested against a real Postgres.
