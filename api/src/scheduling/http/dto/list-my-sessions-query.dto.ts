import type { ListMySessionsQuery, SessionScope } from '@contracts';
import { IsIn, IsOptional } from 'class-validator';

const SCOPES: readonly SessionScope[] = ['upcoming', 'all'];

export class ListMySessionsQueryDto implements ListMySessionsQuery {
  @IsOptional()
  @IsIn(SCOPES)
  scope?: SessionScope;
}
