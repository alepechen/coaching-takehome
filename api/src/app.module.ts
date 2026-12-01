import { Module } from '@nestjs/common';
import { HealthController } from './shared/health.controller';

/** Composition root: modules are wired and ports bound to adapters here. */
@Module({
  controllers: [HealthController],
})
export class AppModule {}
