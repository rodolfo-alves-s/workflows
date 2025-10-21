import { Controller, Get } from '@nestjs/common';
import { PrismaService } from './infrastructure/prisma.service';
import { RedisService } from './infrastructure/redis.service';

@Controller('health')
export class HealthController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
  ) {}

  @Get()
  async getHealth(): Promise<{ ok: boolean; db: string; cache: string } | { ok: false; error: string } > {
    try {
      // DB check
      await this.prisma.$queryRaw`SELECT 1`;

      // Cache check
      const pong = await this.redis.ping();

      return { ok: true, db: 'ok', cache: pong };
    } catch (err: any) {
      return { ok: false, error: err?.message ?? 'unknown error' };
    }
  }
}

