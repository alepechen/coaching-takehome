import { DynamicModule, Module, ModuleMetadata, Type } from '@nestjs/common';
import { AVAILABILITY_REPOSITORY } from './application/availability.repository';
import { BookSession } from './application/book-session';
import { CancelSession } from './application/cancel-session';
import { ListMyAvailability } from './application/list-my-availability';
import { ListMySessions } from './application/list-my-sessions';
import { ListOpenSlots } from './application/list-open-slots';
import { PublishAvailability } from './application/publish-availability';
import { SESSION_REPOSITORY } from './application/session.repository';
import { AvailabilityController } from './http/availability.controller';
import { SessionsController } from './http/sessions.controller';
import { PrismaAvailabilityRepository } from './infrastructure/prisma-availability.repository';
import { PrismaSessionRepository } from './infrastructure/prisma-session.repository';
import { SESSION_EVENTS } from './ports/session-events.port';
import type { SessionEvents } from './ports/session-events.port';
import { STUDENT_ACCESS } from './ports/student-access.port';
import type { StudentAccess } from './ports/student-access.port';

/**
 * How a port gets its adapter: `useClass` to create it here, or `useExisting`
 * to use one that a module listed in `imports` exports.
 */
export type AdapterBinding<T> =
  { useClass: Type<T> } | { useExisting: Type<T> };

export type SchedulingPorts = {
  imports: NonNullable<ModuleMetadata['imports']>;
  studentAccess: AdapterBinding<StudentAccess>;
  sessionEvents: AdapterBinding<SessionEvents>;
};

@Module({})
export class SchedulingModule {
  static register(ports: SchedulingPorts): DynamicModule {
    return {
      module: SchedulingModule,
      imports: ports.imports,
      controllers: [AvailabilityController, SessionsController],
      providers: [
        PublishAvailability,
        ListMyAvailability,
        ListOpenSlots,
        BookSession,
        CancelSession,
        ListMySessions,
        {
          provide: AVAILABILITY_REPOSITORY,
          useClass: PrismaAvailabilityRepository,
        },
        { provide: SESSION_REPOSITORY, useClass: PrismaSessionRepository },
        { provide: STUDENT_ACCESS, ...ports.studentAccess },
        { provide: SESSION_EVENTS, ...ports.sessionEvents },
      ],
    };
  }
}
