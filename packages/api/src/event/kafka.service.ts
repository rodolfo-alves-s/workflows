import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';

@Injectable()
export class KafkaService implements OnModuleInit, OnModuleDestroy {
  private producer: any | null = null;

  async onModuleInit(): Promise<void> {
    const brokers = process.env.KAFKA_BROKERS;
    if (!brokers) return;
    try {
      // Lazy load via require to avoid TS module resolution at compile time
      // eslint-disable-next-line @typescript-eslint/no-var-requires
      const mod: any = require('kafkajs');
      const Kafka = mod.Kafka;
      const kafka = new Kafka({ brokers: String(brokers).split(',') });
      const producer = kafka.producer();
      await producer.connect();
      this.producer = producer;
    } catch {
      this.producer = null;
    }
  }

  async onModuleDestroy(): Promise<void> {
    if (this.producer) await this.producer.disconnect().catch(() => {});
  }

  async publish(topic: string, message: any): Promise<void> {
    if (!this.producer) {
      // fallback no-op (dev without Kafka)
      return;
    }
    await this.producer.send({ topic, messages: [{ value: JSON.stringify(message) }] });
  }
}
