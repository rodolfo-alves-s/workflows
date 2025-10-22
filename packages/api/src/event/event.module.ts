import { Module } from '@nestjs/common';
import { EventController } from './event.controller';
import { KafkaService } from './kafka.service';
import { ApiKeyGuard } from './api-key.guard';
import { PgService } from '../infrastructure/pg.service';

@Module({
  controllers: [EventController],
  providers: [KafkaService, ApiKeyGuard, PgService],
})
export class EventModule {}

