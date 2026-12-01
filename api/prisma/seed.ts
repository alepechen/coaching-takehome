// Demo data. Idempotent: wipes every table, then inserts, so `npm run setup`
// doubles as a reset. Times are computed from the moment it runs.
import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { hash } from 'bcryptjs';
import { DateTime } from 'luxon';
import { PrismaClient } from '../src/generated/prisma/client';
import type { Role } from '../src/generated/prisma/client';

/** Shared by every demo account; listed in the README. */
const DEMO_PASSWORD = 'demo-password';
const PROGRAM = 'Leadership Accelerator';
const DAYS_AHEAD = 14;
const HALF_HOUR_MS = 30 * 60_000;
const HOUR_MS = 60 * 60_000;

type SeedUser = {
  key: string;
  role: Role;
  displayName: string;
  timeZone: string;
  enrollment?: 'ACTIVE' | 'SUSPENDED';
};

// example.com is reserved for examples, so these addresses reach no one.
const USERS: SeedUser[] = [
  {
    key: 'maya',
    role: 'COACH',
    displayName: 'Maya Chen',
    timeZone: 'America/Toronto',
  },
  {
    key: 'liam',
    role: 'COACH',
    displayName: 'Liam Tremblay',
    timeZone: 'America/Vancouver',
  },
  {
    key: 'camille',
    role: 'COACH',
    displayName: 'Camille Dubois',
    timeZone: 'Europe/Paris',
  },
  {
    key: 'noah',
    role: 'STUDENT',
    displayName: 'Noah Patel',
    timeZone: 'America/Toronto',
    enrollment: 'ACTIVE',
  },
  {
    key: 'sofia',
    role: 'STUDENT',
    displayName: 'Sofia Martin',
    timeZone: 'America/Vancouver',
    enrollment: 'SUSPENDED',
  },
  {
    key: 'lucas',
    role: 'STUDENT',
    displayName: 'Lucas Bernard',
    timeZone: 'Europe/Paris',
    enrollment: 'ACTIVE',
  },
  // No enrollment: the admin registers her during the demo.
  {
    key: 'emma',
    role: 'STUDENT',
    displayName: 'Emma Roy',
    timeZone: 'America/Toronto',
  },
  {
    key: 'ines',
    role: 'ENROLLMENT_ADMIN',
    displayName: 'Inès Gagnon',
    timeZone: 'America/Toronto',
  },
];

/** Local start time and length in minutes. Each coach gets a different day. */
const DAY_PATTERNS: [string, number][][] = [
  [
    ['09:00', 60],
    ['10:30', 30],
    ['13:00', 60],
    ['15:00', 30],
  ],
  [
    ['09:30', 30],
    ['11:00', 60],
    ['14:00', 30],
    ['16:00', 60],
  ],
  [
    ['10:00', 60],
    ['13:30', 30],
    ['14:30', 60],
  ],
];

type Range = { startsAt: Date; endsAt: Date };
type Slot = Range & { id: string };

function emailOf({ displayName }: SeedUser): string {
  // "Inès Gagnon" -> "ines.gagnon@example.com"
  const local = displayName
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/\s+/g, '.');
  return `${local}@example.com`;
}

function overlaps(a: Range, b: Range): boolean {
  return a.startsAt < b.endsAt && b.startsAt < a.endsAt;
}

/** The next :00 or :30 at least `leadMs` from now. */
function nextHalfHour(now: Date, leadMs: number): Date {
  return new Date(
    Math.ceil((now.getTime() + leadMs) / HALF_HOUR_MS) * HALF_HOUR_MS,
  );
}

/** Weekday blocks in the coach's local working hours, starting after `now`. */
function workingHourBlocks(
  timeZone: string,
  coachIndex: number,
  now: Date,
): Range[] {
  const today = DateTime.fromJSDate(now).setZone(timeZone).startOf('day');
  const blocks: Range[] = [];
  for (let day = 0; day < DAYS_AHEAD; day++) {
    const date = today.plus({ days: day });
    if (date.weekday > 5) continue; // Saturday, Sunday
    const pattern = DAY_PATTERNS[(day + coachIndex) % DAY_PATTERNS.length];
    for (const [time, minutes] of pattern) {
      const [hour, minute] = time.split(':').map(Number);
      const start = date.set({ hour, minute });
      if (start.toJSDate() <= now) continue;
      blocks.push({
        startsAt: start.toJSDate(),
        endsAt: start.plus({ minutes }).toJSDate(),
      });
    }
  }
  return blocks;
}

async function main(): Promise<void> {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error('DATABASE_URL is not set (see api/.env.example)');
  const prisma = new PrismaClient({
    adapter: new PrismaPg({ connectionString: url }),
  });
  const now = new Date();
  const passwordHash = await hash(DEMO_PASSWORD, 10);

  try {
    await prisma.$transaction(async (tx) => {
      await tx.$executeRaw`TRUNCATE TABLE notification, session, availability_block, enrollment, "user"`;

      const ids = new Map<string, string>();
      for (const user of USERS) {
        const { id } = await tx.user.create({
          data: {
            email: emailOf(user),
            passwordHash,
            role: user.role,
            displayName: user.displayName,
            timeZone: user.timeZone,
          },
          select: { id: true },
        });
        ids.set(user.key, id);
        if (user.enrollment) {
          await tx.enrollment.create({
            data: {
              studentId: id,
              programName: PROGRAM,
              status: user.enrollment,
            },
          });
        }
      }
      const id = (key: string): string => {
        const value = ids.get(key);
        if (!value) throw new Error(`Unknown seed user ${key}`);
        return value;
      };

      // Noah's session less than 24 hours away, which he can't cancel. Working
      // hours might be more than a day off (e.g. on a Friday evening), so this
      // block is placed 3 hours from now, whatever the local time.
      const soonStart = nextHalfHour(now, 3 * HOUR_MS);
      const soon: Range = {
        startsAt: soonStart,
        endsAt: new Date(soonStart.getTime() + HALF_HOUR_MS),
      };

      const coaches = USERS.filter(({ role }) => role === 'COACH');
      const blocksByCoach = new Map<string, Range[]>();
      coaches.forEach((coach, index) => {
        const blocks = workingHourBlocks(coach.timeZone, index, now);
        blocksByCoach.set(
          coach.key,
          coach.key === 'maya'
            ? [soon, ...blocks.filter((block) => !overlaps(block, soon))]
            : blocks,
        );
      });

      const slotsByCoach = new Map<string, Slot[]>();
      for (const [key, blocks] of blocksByCoach) {
        const created = await tx.availabilityBlock.createManyAndReturn({
          data: blocks.map((block) => ({ coachId: id(key), ...block })),
          select: { id: true, startsAt: true, endsAt: true },
        });
        slotsByCoach.set(
          key,
          created.sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime()),
        );
      }

      const book = async (
        studentKey: string,
        coachKey: string,
        pick: (blocks: Slot[]) => Slot | undefined,
      ) => {
        const block = pick(slotsByCoach.get(coachKey) ?? []);
        if (!block) throw new Error(`No block to book for ${studentKey}`);
        await tx.session.create({
          data: {
            blockId: block.id,
            coachId: id(coachKey),
            studentId: id(studentKey),
            startsAt: block.startsAt,
            endsAt: block.endsAt,
          },
        });
      };
      const atLeastDaysAway = (days: number) => (blocks: Slot[]) =>
        blocks.find(
          ({ startsAt }) =>
            startsAt.getTime() > now.getTime() + days * 24 * HOUR_MS,
        );

      // Noah: one session he can't cancel any more, one he can.
      await book('noah', 'maya', (blocks) =>
        blocks.find(
          ({ startsAt }) => startsAt.getTime() === soon.startsAt.getTime(),
        ),
      );
      await book('noah', 'camille', atLeastDaysAway(3));
      // Sofia is suspended but can still see and cancel this one.
      await book('sofia', 'liam', atLeastDaysAway(4));
    });
  } finally {
    await prisma.$disconnect();
  }

  console.log(`Seeded ${USERS.length} accounts (password "${DEMO_PASSWORD}"):`);
  for (const user of USERS) {
    console.log(`  ${user.role.padEnd(16)} ${emailOf(user)}`);
  }
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
