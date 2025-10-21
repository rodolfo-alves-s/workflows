import { Body, Controller, Delete, Get, Param, Post, Put, UseGuards } from '@nestjs/common';
import { FieldsService } from './fields.service';
import { BoardEditorGuard } from './boards.guards';

@Controller('boards/:boardId/fields')
@UseGuards(BoardEditorGuard)
export class FieldsController {
  constructor(private readonly service: FieldsService) {}

  @Get()
  async list(@Param('boardId') boardId: string) { return this.service.list(boardId); }

  @Post()
  async create(@Param('boardId') boardId: string, @Body() body: any) { return this.service.create(boardId, body); }

  @Get(':id')
  async get(@Param('boardId') boardId: string, @Param('id') id: string) { return this.service.get(boardId, id); }

  @Put(':id')
  async update(@Param('boardId') boardId: string, @Param('id') id: string, @Body() body: any) { return this.service.update(boardId, id, body); }

  @Delete(':id')
  async remove(@Param('boardId') boardId: string, @Param('id') id: string) { return this.service.remove(boardId, id); }

  // Options
  @Get(':fieldId/options')
  async listOptions(@Param('fieldId') fieldId: string) { return this.service.listOptions(fieldId); }
  @Post(':fieldId/options')
  async createOption(@Param('fieldId') fieldId: string, @Body() body: any) { return this.service.createOption(fieldId, body); }
  @Put(':fieldId/options/:id')
  async updateOption(@Param('fieldId') fieldId: string, @Param('id') id: string, @Body() body: any) { return this.service.updateOption(fieldId, id, body); }
  @Delete(':fieldId/options/:id')
  async removeOption(@Param('fieldId') fieldId: string, @Param('id') id: string) { return this.service.removeOption(fieldId, id); }

  // Visibility
  @Get(':fieldId/visibility')
  async listVisibility(@Param('fieldId') fieldId: string) { return this.service.listVisibility(fieldId); }
  @Post(':fieldId/visibility/:phaseId')
  async addVisibility(@Param('fieldId') fieldId: string, @Param('phaseId') phaseId: string) { return this.service.addVisibility(fieldId, phaseId); }
  @Delete(':fieldId/visibility/:id')
  async removeVisibility(@Param('fieldId') fieldId: string, @Param('id') id: string) { return this.service.removeVisibility(fieldId, id); }
}

