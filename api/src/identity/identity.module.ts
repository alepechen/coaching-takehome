import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { JwtModule } from '@nestjs/jwt';
import { requireEnv } from '../shared/require-env';
import { GetMe } from './application/get-me';
import { ListCoaches } from './application/list-coaches';
import { ListStudents } from './application/list-students';
import { Login } from './application/login';
import { USER_REPOSITORY } from './application/user.repository';
import { AuthController } from './http/auth.controller';
import { DirectoryController } from './http/directory.controller';
import { JwtAuthGuard } from './http/jwt-auth.guard';
import { RolesGuard } from './http/roles.guard';
import { PrismaUserRepository } from './infrastructure/prisma-user.repository';

@Module({
  imports: [
    JwtModule.registerAsync({
      useFactory: () => ({
        secret: requireEnv('JWT_SECRET'),
        signOptions: { algorithm: 'HS256', expiresIn: '8h' },
        verifyOptions: { algorithms: ['HS256'] },
      }),
    }),
  ],
  controllers: [AuthController, DirectoryController],
  providers: [
    Login,
    GetMe,
    ListCoaches,
    ListStudents,
    { provide: USER_REPOSITORY, useClass: PrismaUserRepository },
    // Global guards run in this order: authenticate, then check the role.
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
  ],
})
export class IdentityModule {}
