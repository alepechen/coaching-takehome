import type { CoachView, StudentView, UserView } from '@contracts';
import { Controller, Get } from '@nestjs/common';
import { GetMe } from '../application/get-me';
import { ListCoaches } from '../application/list-coaches';
import { ListStudents } from '../application/list-students';
import type { AuthenticatedUser } from './authenticated-user';
import { CurrentUser } from './current-user.decorator';
import { Roles } from './roles.decorator';
import { toCoachView, toStudentView, toUserView } from './user.mapper';

@Controller()
export class DirectoryController {
  constructor(
    private readonly getMe: GetMe,
    private readonly listCoaches: ListCoaches,
    private readonly listStudents: ListStudents,
  ) {}

  @Get('me')
  async me(@CurrentUser() user: AuthenticatedUser): Promise<UserView> {
    return toUserView(await this.getMe.execute(user.id));
  }

  @Get('coaches')
  async coaches(): Promise<CoachView[]> {
    return (await this.listCoaches.execute()).map(toCoachView);
  }

  @Roles(['ENROLLMENT_ADMIN'])
  @Get('students')
  async students(): Promise<StudentView[]> {
    return (await this.listStudents.execute()).map(toStudentView);
  }
}
