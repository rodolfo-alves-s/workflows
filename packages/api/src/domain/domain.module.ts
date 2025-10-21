import { Module } from '@nestjs/common';
import { DomainController } from './domain.controller';
import { DomainService } from './domain.service';
import { PgService } from '../infrastructure/pg.service';
import { OrgAdminGuard } from '../auth/org-admin.guard';

@Module({
  controllers: [DomainController],
  providers: [DomainService, PgService, OrgAdminGuard],
})
export class DomainModule {}

