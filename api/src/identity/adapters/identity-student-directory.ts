import { Injectable } from '@nestjs/common';
import { UserRepository } from '../repositories/user.repository';

/**
 * Answers enrollment's `StudentDirectory` port. Identity doesn't import the
 * port: `AppModule` binds this class, and TypeScript checks the shape there.
 */
@Injectable()
export class IdentityStudentDirectory {
  constructor(private readonly users: UserRepository) {}

  async isStudent(userId: string): Promise<boolean> {
    const user = await this.users.findById(userId);
    return user?.role === 'STUDENT';
  }
}
