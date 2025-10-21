import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { HealthController } from './health.controller';
import { RedisService } from './infrastructure/redis.service';

@Module({
  imports: [],
  controllers: [AppController, HealthController],
  providers: [RedisService],
})
export class AppModule {}
