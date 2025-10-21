import { Module } from '@nestjs/common';
import { WebhookController } from './webhook.controller';
import { WebhookService } from './webhook.service';
import { PgService } from '../infrastructure/pg.service';
import { OrgAdminGuard } from '../auth/org-admin.guard';

@Module({
  controllers: [WebhookController],
  providers: [WebhookService, PgService, OrgAdminGuard],
})
export class WebhookModule {}

