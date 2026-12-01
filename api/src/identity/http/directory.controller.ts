import type { CoachView, StudentView, UserView } from '@contracts';
import { Controller, Get } from '@nestjs/common';
import { UserService } from '../services/user.service';
import type { AuthenticatedUser } from './authenticated-user';
import { CurrentUser } from './current-user.decorator';
import { Roles } from './roles.decorator';
import { toCoachView, toStudentView, toUserView } from './user.mapper';

@Controller()
export class DirectoryController {
  constructor(private readonly users: UserService) {}

  @Get('me')
  async me(@CurrentUser() user: AuthenticatedUser): Promise<UserView> {
    return toUserView(await this.users.getMe(user.id));
  }

  @Get('coaches')
  async coaches(): Promise<CoachView[]> {
    return (await this.users.listCoaches()).map(toCoachView);
  }

  @Roles(['ENROLLMENT_ADMIN'])
  @Get('students')
  async students(): Promise<StudentView[]> {
    return (await this.users.listStudents()).map(toStudentView);
  }
}
