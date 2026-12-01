import type { BookSessionRequest } from '@contracts';
import { IsUUID } from 'class-validator';

export class BookSessionDto implements BookSessionRequest {
  @IsUUID()
  blockId: string = '';
}
