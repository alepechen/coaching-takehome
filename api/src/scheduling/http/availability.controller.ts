import type { AvailabilityBlockView, OpenSlotView } from '@contracts';
import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
} from '@nestjs/common';
import { CurrentUser, Roles } from '../../identity';
import type { AuthenticatedUser } from '../../identity';
import { AvailabilityService } from '../services/availability.service';
import { toAvailabilityBlockView, toOpenSlotView } from './availability.mapper';
import { DateRangeQueryDto } from './dto/date-range-query.dto';
import { PublishAvailabilityDto } from './dto/publish-availability.dto';

@Controller('coaches')
export class AvailabilityController {
  constructor(private readonly availability: AvailabilityService) {}

  @Roles(['COACH'])
  @Post('me/availability')
  async publish(
    @CurrentUser() coach: AuthenticatedUser,
    @Body() body: PublishAvailabilityDto,
  ): Promise<AvailabilityBlockView[]> {
    const blocks = body.blocks.map((block) => ({
      startsAt: new Date(block.startsAt),
      endsAt: new Date(block.endsAt),
    }));
    const published = await this.availability.publish(coach.id, blocks);
    return published.map(toAvailabilityBlockView);
  }

  @Roles(['COACH'])
  @Get('me/availability')
  async mine(
    @CurrentUser() coach: AuthenticatedUser,
    @Query() { from, to }: DateRangeQueryDto,
  ): Promise<AvailabilityBlockView[]> {
    const blocks = await this.availability.listMine(
      coach.id,
      new Date(from),
      new Date(to),
    );
    return blocks.map(toAvailabilityBlockView);
  }

  @Roles(['STUDENT'])
  @Get(':coachId/slots')
  async openSlots(
    @Param('coachId', ParseUUIDPipe) coachId: string,
    @Query() { from, to }: DateRangeQueryDto,
  ): Promise<OpenSlotView[]> {
    const slots = await this.availability.listOpenSlots(
      coachId,
      new Date(from),
      new Date(to),
    );
    return slots.map(toOpenSlotView);
  }
}
