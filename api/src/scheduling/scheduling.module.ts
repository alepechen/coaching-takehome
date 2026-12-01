import { DynamicModule, Module } from '@nestjs/common';
import type { AdapterBinding, ModuleImports } from '../shared/adapter-binding';
import { AvailabilityController } from './http/availability.controller';
import { SessionsController } from './http/sessions.controller';
import { SESSION_EVENTS } from './ports/session-events.port';
import type { SessionEvents } from './ports/session-events.port';
import { STUDENT_ACCESS } from './ports/student-access.port';
import type { StudentAccess } from './ports/student-access.port';
import { AvailabilityRepository } from './repositories/availability.repository';
import { SessionRepository } from './repositories/session.repository';
import { AvailabilityService } from './services/availability.service';
import { SessionService } from './services/session.service';

export type SchedulingPorts = {
  imports: ModuleImports;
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
        AvailabilityRepository,
        SessionRepository,
        { provide: STUDENT_ACCESS, ...ports.studentAccess },
        { provide: SESSION_EVENTS, ...ports.sessionEvents },
      ],
    };
  }
}
