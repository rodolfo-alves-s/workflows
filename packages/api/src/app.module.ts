import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { HealthController } from './health.controller';
import { RedisService } from './infrastructure/redis.service';
import { PgService } from './infrastructure/pg.service';
import { AuthModule } from './auth/auth.module';
import { DomainModule } from './domain/domain.module';

@Module({
  imports: [AuthModule, DomainModule],
  controllers: [AppController, HealthController],
  providers: [RedisService, PgService],
})
export class AppModule {}
