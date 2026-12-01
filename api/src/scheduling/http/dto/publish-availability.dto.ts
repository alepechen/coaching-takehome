import type { BlockInput, PublishAvailabilityRequest } from '@contracts';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsObject,
  ValidateNested,
} from 'class-validator';
import { IsInstant } from './is-instant';

export class BlockInputDto implements BlockInput {
  @IsInstant()
  startsAt: string = '';

  @IsInstant()
  endsAt: string = '';
}

export class PublishAvailabilityDto implements PublishAvailabilityRequest {
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(100)
  // Without this, a `null` entry would skip nested validation.
  @IsObject({ each: true })
  @ValidateNested({ each: true })
  @Type(() => BlockInputDto)
  blocks: BlockInputDto[] = [];
}
