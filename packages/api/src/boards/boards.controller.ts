import { Body, Controller, Delete, Get, Param, Post, Put, Req, UseGuards } from '@nestjs/common';
import { BoardsService } from './boards.service';
import { BoardEditorGuard, BoardOwnerGuard, BoardViewerGuard } from './boards.guards';
import { CreateBoardDto, UpdateBoardDto, CreateMembershipDto, UpdateMembershipDto, CreatePhaseDto, UpdatePhaseDto } from './boards.dto';

@Controller('boards')
export class BoardsController {
  constructor(private readonly service: BoardsService) {}

  @Post()
  async create(@Body() body: CreateBoardDto, @Req() req: any) {
    const { name, scopeDomainId, description } = body;
    return this.service.create(req.user?.tenantId, req.user?.userId, name, scopeDomainId, description);
  }

  @Get()
  async list(@Req() req: any) {
    return this.service.listForUser(req.user?.userId);
  }

  @UseGuards(BoardViewerGuard)
  @Get(':id')
  async get(@Param('id') id: string) {
    return this.service.get(id);
  }

  @UseGuards(BoardEditorGuard)
  @Put(':id')
  async update(@Param('id') id: string, @Body() body: UpdateBoardDto) {
    return this.service.update(id, body.name, body.scopeDomainId, body.description ?? null);
  }

  @UseGuards(BoardOwnerGuard)
  @Delete(':id')
  async remove(@Param('id') id: string) {
    return this.service.remove(id);
  }

  // Memberships
  @UseGuards(BoardOwnerGuard)
  @Get(':boardId/members')
  async listMembers(@Param('boardId') boardId: string) {
    return this.service.listMembers(boardId);
  }
  @UseGuards(BoardOwnerGuard)
  @Post(':boardId/members')
  async addMember(@Param('boardId') boardId: string, @Body() body: CreateMembershipDto) {
    return this.service.addMember(boardId, body.userId, body.role);
  }
  @UseGuards(BoardOwnerGuard)
  @Put(':boardId/members/:id')
  async updateMember(@Param('id') id: string, @Body() body: UpdateMembershipDto) {
    return this.service.updateMember(id, body.role);
  }
  @UseGuards(BoardOwnerGuard)
  @Delete(':boardId/members/:id')
  async removeMember(@Param('id') id: string) {
    return this.service.removeMember(id);
  }

  // Phases
  @UseGuards(BoardEditorGuard)
  @Get(':boardId/phases')
  async listPhases(@Param('boardId') boardId: string) {
    return this.service.listPhases(boardId);
  }
  @UseGuards(BoardEditorGuard)
  @Post(':boardId/phases')
  async createPhase(@Param('boardId') boardId: string, @Body() body: CreatePhaseDto) {
    return this.service.createPhase(boardId, body.name, body.order, body.movementPolicy, body.entry_conditions_json);
  }
  @UseGuards(BoardEditorGuard)
  @Put(':boardId/phases/:id')
  async updatePhase(@Param('id') id: string, @Body() body: UpdatePhaseDto) {
    return this.service.updatePhase(id, body.name, body.order, body.movementPolicy, body.entry_conditions_json);
  }
  @UseGuards(BoardEditorGuard)
  @Delete(':boardId/phases/:id')
  async removePhase(@Param('id') id: string) {
    return this.service.removePhase(id);
  }
}
