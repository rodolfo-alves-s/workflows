import { Module } from '@nestjs/common';

import { WorkersController } from './workers.controller';

@Module({
  imports: [],
  controllers: [WorkersController],
  providers: [],
})
export class WorkersModule {}

