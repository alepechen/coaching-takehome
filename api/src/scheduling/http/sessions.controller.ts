import type { SessionView } from '@contracts';
import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
} from '@nestjs/common';
import { CurrentUser, Roles } from '../../identity';
import type { AuthenticatedUser } from '../../identity';
import { SessionService } from '../services/session.service';
import { BookSessionDto } from './dto/book-session.dto';
import { ListMySessionsQueryDto } from './dto/list-my-sessions-query.dto';
import { toSessionView } from './session.mapper';

@Roles(['STUDENT'])
@Controller()
export class SessionsController {
  constructor(private readonly sessions: SessionService) {}

  @Post('sessions')
  async book(
    @CurrentUser() student: AuthenticatedUser,
    @Body() { blockId }: BookSessionDto,
  ): Promise<SessionView> {
    return toSessionView(await this.sessions.book(student.id, blockId));
  }

  @Post('sessions/:id/cancel')
  @HttpCode(200)
  async cancel(
    @CurrentUser() student: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) sessionId: string,
  ): Promise<SessionView> {
    return toSessionView(await this.sessions.cancel(student.id, sessionId));
  }

  @Get('students/me/sessions')
  async mine(
    @CurrentUser() student: AuthenticatedUser,
    @Query() { scope = 'upcoming' }: ListMySessionsQueryDto,
  ): Promise<SessionView[]> {
    const sessions = await this.sessions.listMine(student.id, scope);
    return sessions.map(toSessionView);
  }
}
