import 'reflect-metadata';

import { NestFactory } from '@nestjs/core';

import { WorkersModule } from './workers.module';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(WorkersModule);
  await app.listen(process.env.WORKERS_PORT ? Number(process.env.WORKERS_PORT) : 3001);
}

bootstrap();

