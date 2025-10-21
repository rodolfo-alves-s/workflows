import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { HealthController } from './health.controller';
import { PrismaService } from './infrastructure/prisma.service';
import { RedisService } from './infrastructure/redis.service';

@Module({
  imports: [],
  controllers: [AppController, HealthController],
  providers: [PrismaService, RedisService],
})
export class AppModule {}
