import type { DateRangeQuery } from '@contracts';
import { IsInstant } from './is-instant';

export class DateRangeQueryDto implements DateRangeQuery {
  @IsInstant()
  from: string = '';

  @IsInstant()
  to: string = '';
}
