import { DynamicModule, Module, ModuleMetadata, Type } from '@nestjs/common';
import { AvailabilityController } from './http/availability.controller';
import { SessionsController } from './http/sessions.controller';
import { SESSION_EVENTS } from './ports/session-events.port';
import type { SessionEvents } from './ports/session-events.port';
import { STUDENT_ACCESS } from './ports/student-access.port';
import type { StudentAccess } from './ports/student-access.port';
import { AVAILABILITY_REPOSITORY } from './repositories/availability.repository';
import { PrismaAvailabilityRepository } from './repositories/prisma-availability.repository';
import { PrismaSessionRepository } from './repositories/prisma-session.repository';
import { SESSION_REPOSITORY } from './repositories/session.repository';
import { AvailabilityService } from './services/availability.service';
import { SessionService } from './services/session.service';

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
        AvailabilityService,
        SessionService,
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
