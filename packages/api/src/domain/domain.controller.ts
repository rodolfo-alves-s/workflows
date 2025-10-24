import { Body, Controller, Delete, Get, Param, Post, Put, Req, UseGuards } from '@nestjs/common';
import { DomainService } from './domain.service';
import { CreateDomainDto, UpdateDomainDto } from './domain.dto';
import { OrgAdminGuard } from '../auth/org-admin.guard';
import { z } from 'zod';

@Controller('domains')
@UseGuards(OrgAdminGuard)
export class DomainController {
  constructor(private readonly service: DomainService) {}

  @Get()
  async list(@Req() req: any) {
    const tenantId = req.user?.tenantId as string;
    return this.service.list(tenantId);
  }

  @Get(':id')
  async get(@Param('id') id: string, @Req() req: any) {
    const tenantId = req.user?.tenantId as string;
    return this.service.get(tenantId, id);
  }

  @Post()
  async create(@Body() body: CreateDomainDto, @Req() req: any) {
    const tenantId = req.user?.tenantId as string;
    return this.service.create(tenantId, body);
  }

  @Put(':id')
  async update(@Param('id') id: string, @Body() body: UpdateDomainDto, @Req() req: any) {
    const tenantId = req.user?.tenantId as string;
    return this.service.update(tenantId, id, body);
  }

  @Put(':id/primary_key')
  async setPrimary(@Param('id') id: string, @Body() body: any, @Req() req: any) {
    const tenantId = req.user?.tenantId as string;
    const schema = z.object({ propertyId: z.string().uuid() });
    const { propertyId } = schema.parse(body);
    return this.service.setPrimaryKey(tenantId, id, propertyId);
  }

  @Delete(':id')
  async remove(@Param('id') id: string, @Req() req: any) {
    const tenantId = req.user?.tenantId as string;
    return this.service.remove(tenantId, id);
  }
}
