import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import { z } from 'zod';
import { ApiKeyGuard } from './api-key.guard';
import { KafkaService } from './kafka.service';
import { Public } from '../auth/public.decorator';

// Generic, domain-centric event: describes a domain record or batch of records.
// This keeps the API agnostic to business-specific types.
const EventSchema = z.object({
  domain: z.string().min(1),
  payload: z.unknown(), // object or array of objects
  action: z.string().optional(), // e.g. UPSERT | DELETE | BATCH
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
    const message = {
      kind: 'GENERIC_DOMAIN_EVENT',
      domain: evt.domain,
      payload: evt.payload,
      action: evt.action ?? 'UPSERT',
      source: evt.source ?? {},
      timestamp: evt.timestamp ?? Date.now(),
    };
    await this.kafka.publish(process.env.KAFKA_TOPIC_EVENTS ?? 'events.ingest', message);
    return { ok: true };
  }
}
