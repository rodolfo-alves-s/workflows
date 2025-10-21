import { Body, Controller, Delete, Get, Param, Post, Put, Query, Req, UseGuards } from '@nestjs/common';
import { WebhookService } from './webhook.service';
import { CreateWebhookDto, UpdateWebhookDto } from './webhook.dto';
import { OrgAdminGuard } from '../auth/org-admin.guard';

@Controller('webhooks')
@UseGuards(OrgAdminGuard)
export class WebhookController {
  constructor(private readonly service: WebhookService) {}

  @Get()
  async list(@Req() req: any) {
    return this.service.list(req.user?.tenantId);
  }

  @Get(':id')
  async get(@Param('id') id: string, @Query('include') include: string | undefined, @Req() req: any) {
    const includeAuth = include?.split(',').includes('auth');
    return this.service.get(req.user?.tenantId, id, includeAuth);
  }

  @Post()
  async create(@Body() body: CreateWebhookDto, @Req() req: any) {
    return this.service.create(req.user?.tenantId, body);
  }

  @Put(':id')
  async update(@Param('id') id: string, @Body() body: UpdateWebhookDto, @Req() req: any) {
    return this.service.update(req.user?.tenantId, id, body);
  }

  @Delete(':id')
  async remove(@Param('id') id: string, @Req() req: any) {
    return this.service.remove(req.user?.tenantId, id);
  }
}

