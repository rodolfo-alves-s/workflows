import { Controller, Get, Req } from '@nestjs/common';
import { PgService } from '../infrastructure/pg.service';

@Controller('users')
export class UsersController {
  constructor(private readonly db: PgService) {}

  @Get()
  async list(@Req() req: any) {
    const tenantId = req.user?.tenantId as string;
    const res = await this.db.query('select id, email, name from "User" where tenant_id = $1 order by created_at desc', [tenantId]);
    return res.rows;
  }
}

