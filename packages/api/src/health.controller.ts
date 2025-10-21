import { Controller, Get } from '@nestjs/common';
import { RedisService } from './infrastructure/redis.service';
import { Client } from 'pg';

@Controller('health')
export class HealthController {
  constructor(private readonly redis: RedisService) {}

  @Get()
  async getHealth(): Promise<{ ok: boolean; db: string; cache: string } | { ok: false; error: string }> {
    try {
      // DB check with pg
      const dbUrl = process.env.DATABASE_URL ?? 'postgresql://workflows:workflows@localhost:5432/workflows?schema=public';
      const client = new Client({ connectionString: dbUrl });
      await client.connect();
      await client.query('SELECT 1');
      await client.end();

      // Cache check
      const pong = await this.redis.ping();

      return { ok: true, db: 'ok', cache: pong };
    } catch (err: any) {
      return { ok: false, error: err?.message ?? 'unknown error' };
    }
  }
}
