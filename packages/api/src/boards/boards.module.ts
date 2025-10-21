import { Module } from '@nestjs/common';
import { BoardsController } from './boards.controller';
import { BoardsService } from './boards.service';
import { PgService } from '../infrastructure/pg.service';
import { RedisService } from '../infrastructure/redis.service';
import { BoardEditorGuard, BoardOwnerGuard, BoardViewerGuard } from './boards.guards';

@Module({
  controllers: [BoardsController],
  providers: [BoardsService, PgService, RedisService, BoardViewerGuard, BoardEditorGuard, BoardOwnerGuard],
})
export class BoardsModule {}

