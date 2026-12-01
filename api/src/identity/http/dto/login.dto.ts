import type { LoginRequest } from '@contracts';
import { IsEmail, IsNotEmpty, IsString } from 'class-validator';

export class LoginDto implements LoginRequest {
  @IsEmail()
  email: string = '';

  @IsString()
  @IsNotEmpty()
  password: string = '';
}
