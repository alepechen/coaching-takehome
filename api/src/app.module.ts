import { Module, ValidationPipe } from '@nestjs/common';
import { APP_FILTER, APP_PIPE } from '@nestjs/core';
import { IdentityModule } from './identity/identity.module';
import { AllStudentsActive } from './scheduling/infrastructure/all-students-active';
import { NoopSessionEvents } from './scheduling/infrastructure/noop-session-events';
import { SchedulingModule } from './scheduling/scheduling.module';
import { ApiExceptionFilter } from './shared/api-exception.filter';
import { HealthController } from './health.controller';
import { SharedModule } from './shared/shared.module';

/** Composition root: modules are wired and ports bound to adapters here. */
@Module({
  imports: [
    SharedModule,
    IdentityModule,
    SchedulingModule.register({
      imports: [],
      studentAccess: { useClass: AllStudentsActive },
      sessionEvents: { useClass: NoopSessionEvents },
    }),
  ],
  controllers: [HealthController],
  // Registered here rather than in main.ts so that tests get them too.
  providers: [
    { provide: APP_FILTER, useClass: ApiExceptionFilter },
    {
      provide: APP_PIPE,
      useValue: new ValidationPipe({ whitelist: true, transform: true }),
    },
  ],
})
export class AppModule {}
