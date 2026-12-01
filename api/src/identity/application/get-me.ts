import { Inject, Injectable } from '@nestjs/common';
import { Unauthenticated } from '../domain/errors';
import type { User } from '../domain/user';
import { USER_REPOSITORY } from './user.repository';
import type { UserRepository } from './user.repository';

@Injectable()
export class GetMe {
  constructor(
    @Inject(USER_REPOSITORY) private readonly users: UserRepository,
  ) {}

  async execute(userId: string): Promise<User> {
    const user = await this.users.findById(userId);
    // A valid token for an account that is gone (e.g. after a reseed).
    if (!user) throw new Unauthenticated('This account no longer exists');
    return user;
  }
}
