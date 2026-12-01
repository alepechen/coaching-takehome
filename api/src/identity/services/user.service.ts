import { Injectable } from '@nestjs/common';
import { Unauthenticated } from '../domain/errors';
import type { User } from '../domain/user';
import { UserRepository } from '../repositories/user.repository';

@Injectable()
export class UserService {
  constructor(private readonly users: UserRepository) {}

  async getMe(userId: string): Promise<User> {
    const user = await this.users.findById(userId);
    // A valid token for an account that is gone (e.g. after a reseed).
    if (!user) throw new Unauthenticated('This account no longer exists');
    return user;
  }

  listCoaches(): Promise<User[]> {
    return this.users.listByRole('COACH');
  }

  listStudents(): Promise<User[]> {
    return this.users.listByRole('STUDENT');
  }
}
