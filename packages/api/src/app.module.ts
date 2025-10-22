import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { HealthController } from './health.controller';
import { RedisService } from './infrastructure/redis.service';
import { PgService } from './infrastructure/pg.service';
import { AuthModule } from './auth/auth.module';
import { DomainModule } from './domain/domain.module';
import { PropertyModule } from './property/property.module';
import { WebhookModule } from './webhook/webhook.module';
import { BoardsModule } from './boards/boards.module';
import { EventModule } from './event/event.module';
import { UsersController } from './users/users.controller';

@Module({
  imports: [AuthModule, DomainModule, PropertyModule, WebhookModule, BoardsModule, EventModule],
  controllers: [AppController, HealthController, UsersController],
  providers: [RedisService, PgService],
})
export class AppModule {}
