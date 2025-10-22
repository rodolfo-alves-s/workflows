import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { PgService } from '../infrastructure/pg.service';

@Injectable()
export class ApiKeyGuard implements CanActivate {
  constructor(private readonly db: PgService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest();
    const key = (req.headers['x-api-key'] as string | undefined)?.trim();
    if (!key) throw new UnauthorizedException('Missing x-api-key');
    // Accept env API_KEY for local/dev
    if (process.env.API_KEY && key === process.env.API_KEY) return true;
    // Otherwise, check tenant table
    const r = await this.db.query('select id from "Tenant" where api_key_hash = $1 limit 1', [key]);
    if (r.rows.length === 0) throw new UnauthorizedException('Invalid API key');
    return true;
  }
}

