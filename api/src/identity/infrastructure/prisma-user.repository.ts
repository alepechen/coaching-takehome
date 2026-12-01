import type { Role } from '@contracts';
import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../shared/prisma.service';
import type { UserRepository } from '../application/user.repository';
import type { User, UserCredentials } from '../domain/user';

/** Everything but the password hash. */
const USER_FIELDS = {
  id: true,
  email: true,
  role: true,
  displayName: true,
  timeZone: true,
} as const;

@Injectable()
export class PrismaUserRepository implements UserRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findCredentialsByEmail(email: string): Promise<UserCredentials | null> {
    const row = await this.prisma.user.findUnique({
      where: { email },
      select: { ...USER_FIELDS, passwordHash: true },
    });
    if (!row) return null;
    const { passwordHash, ...user } = row;
    return { user, passwordHash };
  }

  findById(id: string): Promise<User | null> {
    return this.prisma.user.findUnique({
      where: { id },
      select: USER_FIELDS,
    });
  }

  listByRole(role: Role): Promise<User[]> {
    return this.prisma.user.findMany({
      where: { role },
      select: USER_FIELDS,
      orderBy: { displayName: 'asc' },
    });
  }
}
