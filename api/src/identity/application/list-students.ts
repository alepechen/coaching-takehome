import { Inject, Injectable } from '@nestjs/common';
import type { User } from '../domain/user';
import { USER_REPOSITORY } from './user.repository';
import type { UserRepository } from './user.repository';

@Injectable()
export class ListStudents {
  constructor(
    @Inject(USER_REPOSITORY) private readonly users: UserRepository,
  ) {}

  execute(): Promise<User[]> {
    return this.users.listByRole('STUDENT');
  }
}
