import type { HealthResponse } from '@contracts';
import { Controller, Get } from '@nestjs/common';
import { Public } from './identity';

@Public()
@Controller('health')
export class HealthController {
  @Get()
  check(): HealthResponse {
    return { status: 'ok' };
  }
}
