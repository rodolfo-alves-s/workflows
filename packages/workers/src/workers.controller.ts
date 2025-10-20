import { Controller, Get } from '@nestjs/common';

@Controller()
export class WorkersController {
  @Get('/')
  health(): { ok: boolean; service: string } {
    return { ok: true, service: 'workers' };
  }
}

