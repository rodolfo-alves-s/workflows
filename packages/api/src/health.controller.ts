import { Controller, Get } from '@nestjs/common';
import { RedisService } from './infrastructure/redis.service';
import { PgService } from './infrastructure/pg.service';

@Controller('health')
export class HealthController {
  constructor(private readonly redis: RedisService, private readonly pg: PgService) {}

  @Get()
  async getHealth(): Promise<{ ok: boolean; db: string; cache: string } | { ok: false; error: string }> {
    try {
      // DB check using shared PgService pool
      await this.pg.query('SELECT 1');

      // Cache check
      const pong = await this.redis.ping();

      return { ok: true, db: 'ok', cache: pong };
    } catch (err: any) {
      return { ok: false, error: err?.message ?? 'unknown error' };
    }
  }
}
