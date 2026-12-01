import type { LoginResponse } from '@contracts';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { AuthService } from '../services/auth.service';
import { LoginDto } from './dto/login.dto';
import { Public } from './public.decorator';
import { toUserView } from './user.mapper';

@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Public()
  @Post('login')
  @HttpCode(200)
  async signIn(@Body() body: LoginDto): Promise<LoginResponse> {
    const { accessToken, user } = await this.auth.login(body);
    return { accessToken, user: toUserView(user) };
  }
}
