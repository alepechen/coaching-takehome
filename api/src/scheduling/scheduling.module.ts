import { Module } from '@nestjs/common';
import { AVAILABILITY_REPOSITORY } from './application/availability.repository';
import { ListMyAvailability } from './application/list-my-availability';
import { ListOpenSlots } from './application/list-open-slots';
import { PublishAvailability } from './application/publish-availability';
import { AvailabilityController } from './http/availability.controller';
import { PrismaAvailabilityRepository } from './infrastructure/prisma-availability.repository';

@Module({
  controllers: [AvailabilityController],
  providers: [
    PublishAvailability,
    ListMyAvailability,
    ListOpenSlots,
    {
      provide: AVAILABILITY_REPOSITORY,
      useClass: PrismaAvailabilityRepository,
    },
  ],
})
export class SchedulingModule {}
