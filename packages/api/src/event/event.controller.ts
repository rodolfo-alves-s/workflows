import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import { z } from 'zod';
import { ApiKeyGuard } from './api-key.guard';
import { KafkaService } from './kafka.service';
import { Public } from '../auth/public.decorator';

const EventSchema = z.object({
  type: z.string().min(1),
  payload: z.unknown(),
  source: z.object({ system: z.string().optional(), userId: z.string().optional() }).optional(),
  timestamp: z.number().optional(),
});

@Controller('v1')
@UseGuards(ApiKeyGuard)
@Public()
export class EventController {
  constructor(private readonly kafka: KafkaService) {}

  @Post('event')
  async ingest(@Body() body: unknown): Promise<{ ok: true }> {
    const evt = EventSchema.parse(body);
    const message = { ...evt, timestamp: evt.timestamp ?? Date.now() };
    await this.kafka.publish(process.env.KAFKA_TOPIC_EVENTS ?? 'events.ingest', message);
    return { ok: true };
  }
}
