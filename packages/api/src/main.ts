import { NestFactory } from '@nestjs/core';

import { AppModule } from './app.module';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule);
  const origin = process.env.APP_ORIGIN ?? '*';
  app.enableCors({ origin, credentials: false });
  await app.listen(process.env.PORT ? Number(process.env.PORT) : 3000);
}

bootstrap();
