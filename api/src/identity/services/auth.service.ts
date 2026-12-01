import type { LoginRequest } from '@contracts';
import { Inject, Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { compare } from 'bcryptjs';
import { Unauthenticated } from '../domain/errors';
import type { User } from '../domain/user';
import type { TokenClaims } from './token-claims';
import { USER_REPOSITORY } from '../repositories/user.repository';
import type { UserRepository } from '../repositories/user.repository';

@Injectable()
export class AuthService {
  constructor(
    @Inject(USER_REPOSITORY) private readonly users: UserRepository,
    private readonly jwt: JwtService,
  ) {}

  async login({
    email,
    password,
  }: LoginRequest): Promise<{ accessToken: string; user: User }> {
    const found = await this.users.findCredentialsByEmail(email.toLowerCase());
    if (!found || !(await compare(password, found.passwordHash))) {
      // One message for both, so the API doesn't reveal which emails exist.
      throw new Unauthenticated('Wrong email or password');
    }
    const { user } = found;
    const claims: TokenClaims = {
      sub: user.id,
      role: user.role,
      timeZone: user.timeZone,
    };
    return { accessToken: await this.jwt.signAsync(claims), user };
  }
}
