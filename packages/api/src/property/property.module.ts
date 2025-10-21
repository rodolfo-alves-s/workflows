import { Module } from '@nestjs/common';
import { PropertyController } from './property.controller';
import { PropertyService } from './property.service';
import { PgService } from '../infrastructure/pg.service';
import { OrgAdminGuard } from '../auth/org-admin.guard';

@Module({
  controllers: [PropertyController],
  providers: [PropertyService, PgService, OrgAdminGuard],
})
export class PropertyModule {}

