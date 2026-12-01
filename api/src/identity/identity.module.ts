import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { JwtModule } from '@nestjs/jwt';
import { requireEnv } from '../shared/require-env';
import { IdentityStudentDirectory } from './adapters/identity-student-directory';
import { AuthController } from './http/auth.controller';
import { DirectoryController } from './http/directory.controller';
import { JwtAuthGuard } from './http/jwt-auth.guard';
import { RolesGuard } from './http/roles.guard';
import { UserRepository } from './repositories/user.repository';
import { AuthService } from './services/auth.service';
import { UserService } from './services/user.service';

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
    AuthService,
    UserService,
    UserRepository,
    IdentityStudentDirectory,
    // Global guards run in this order: authenticate, then check the role.
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
  ],
  // For the composition root to bind to enrollment's port.
  exports: [IdentityStudentDirectory],
})
export class IdentityModule {}
