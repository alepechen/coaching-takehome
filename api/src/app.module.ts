import { Module, ValidationPipe } from '@nestjs/common';
import { APP_FILTER, APP_PIPE } from '@nestjs/core';
import { EnrollmentStudentAccess } from './enrollment/adapters/enrollment-student-access';
import { EnrollmentModule } from './enrollment/enrollment.module';
import { IdentityStudentDirectory } from './identity/adapters/identity-student-directory';
import { IdentityModule } from './identity/identity.module';
import { NotifyOnSessionEvents } from './notifications/adapters/notify-on-session-events';
import { NotificationsModule } from './notifications/notifications.module';
import { SchedulingModule } from './scheduling/scheduling.module';
import { ApiExceptionFilter } from './shared/api-exception.filter';
import { HealthController } from './health.controller';
import { SharedModule } from './shared/shared.module';

// One instance, imported both here and by scheduling.
const enrollment = EnrollmentModule.register({
  imports: [IdentityModule],
  studentDirectory: { useExisting: IdentityStudentDirectory },
});

/** Composition root: modules are wired and ports bound to adapters here. */
@Module({
  imports: [
    SharedModule,
    IdentityModule,
    enrollment,
    SchedulingModule.register({
      imports: [NotificationsModule, enrollment],
      studentAccess: { useExisting: EnrollmentStudentAccess },
      sessionEvents: { useExisting: NotifyOnSessionEvents },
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
