import { Body, Controller, Delete, Get, Param, Post, Put, Req, UseGuards } from '@nestjs/common';
import { PropertyService } from './property.service';
import { CreatePropertyDto, UpdatePropertyDto } from './property.dto';
import { OrgAdminGuard } from '../auth/org-admin.guard';

@Controller('domains/:domainId/properties')
@UseGuards(OrgAdminGuard)
export class PropertyController {
  constructor(private readonly service: PropertyService) {}

  @Get()
  async list(@Param('domainId') domainId: string, @Req() req: any) {
    return this.service.list(req.user?.tenantId, domainId);
  }

  @Get(':id')
  async get(@Param('domainId') domainId: string, @Param('id') id: string, @Req() req: any) {
    return this.service.get(req.user?.tenantId, domainId, id);
  }

  @Post()
  async create(@Param('domainId') domainId: string, @Body() body: CreatePropertyDto, @Req() req: any) {
    return this.service.create(req.user?.tenantId, domainId, body);
  }

  @Put(':id')
  async update(
    @Param('domainId') domainId: string,
    @Param('id') id: string,
    @Body() body: UpdatePropertyDto,
    @Req() req: any,
  ) {
    return this.service.update(req.user?.tenantId, domainId, id, body);
  }

  @Delete(':id')
  async remove(@Param('domainId') domainId: string, @Param('id') id: string, @Req() req: any) {
    return this.service.remove(req.user?.tenantId, domainId, id);
  }
}

