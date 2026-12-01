import type { LoginResponse } from '@contracts';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { Login } from '../application/login';
import { LoginDto } from './dto/login.dto';
import { Public } from './public.decorator';
import { toUserView } from './user.mapper';

@Controller('auth')
export class AuthController {
  constructor(private readonly login: Login) {}

  @Public()
  @Post('login')
  @HttpCode(200)
  async signIn(@Body() body: LoginDto): Promise<LoginResponse> {
    const { accessToken, user } = await this.login.execute(body);
    return { accessToken, user: toUserView(user) };
  }
}
