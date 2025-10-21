import { Module } from '@nestjs/common';
import { BoardsController } from './boards.controller';
import { BoardsService } from './boards.service';
import { PgService } from '../infrastructure/pg.service';
import { RedisService } from '../infrastructure/redis.service';
import { BoardEditorGuard, BoardOwnerGuard, BoardViewerGuard } from './boards.guards';
import { FieldsController } from './fields.controller';
import { FieldsService } from './fields.service';

@Module({
  controllers: [BoardsController, FieldsController],
  providers: [BoardsService, FieldsService, PgService, RedisService, BoardViewerGuard, BoardEditorGuard, BoardOwnerGuard],
})
export class BoardsModule {}
