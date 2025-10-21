import { CanActivate, ExecutionContext, Injectable, ForbiddenException } from '@nestjs/common';
import { PgService } from '../infrastructure/pg.service';
import { RedisService } from '../infrastructure/redis.service';

@Injectable()
export class BoardViewerGuard implements CanActivate {
  constructor(private readonly db: PgService, private readonly redis: RedisService) {}
  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    const req = ctx.switchToHttp().getRequest();
    const user = req.user as { userId: string } | undefined;
    const boardId = req.params?.id || req.params?.boardId;
    if (!user?.userId || !boardId) throw new ForbiddenException('Invalid');
    const cacheKey = `bm:${user.userId}:${boardId}`;
    const cached = await this.redis.get(cacheKey);
    if (cached) return true;
    const res = await this.db.query('select 1 from "BoardMembership" where user_id=$1 and board_id=$2 limit 1', [user.userId, boardId]);
    if (res.rows.length === 0) throw new ForbiddenException('Not a member');
    await this.redis.set(cacheKey, '1', 60);
    return true;
  }
}

@Injectable()
export class BoardEditorGuard implements CanActivate {
  constructor(private readonly db: PgService, private readonly redis: RedisService) {}
  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    const req = ctx.switchToHttp().getRequest();
    const user = req.user as { userId: string } | undefined;
    const boardId = req.params?.id || req.params?.boardId;
    if (!user?.userId || !boardId) throw new ForbiddenException('Invalid');
    const cacheKey = `bme:${user.userId}:${boardId}`;
    const cached = await this.redis.get(cacheKey);
    if (cached) return true;
    const res = await this.db.query<{ role: string }>('select role from "BoardMembership" where user_id=$1 and board_id=$2 limit 1', [user.userId, boardId]);
    const role = res.rows[0]?.role;
    if (!role || (role !== 'owner' && role !== 'editor')) throw new ForbiddenException('Requires editor');
    await this.redis.set(cacheKey, '1', 60);
    return true;
  }
}

@Injectable()
export class BoardOwnerGuard implements CanActivate {
  constructor(private readonly db: PgService, private readonly redis: RedisService) {}
  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    const req = ctx.switchToHttp().getRequest();
    const user = req.user as { userId: string } | undefined;
    const boardId = req.params?.id || req.params?.boardId;
    if (!user?.userId || !boardId) throw new ForbiddenException('Invalid');
    const cacheKey = `bmo:${user.userId}:${boardId}`;
    const cached = await this.redis.get(cacheKey);
    if (cached) return true;
    const res = await this.db.query<{ role: string }>('select role from "BoardMembership" where user_id=$1 and board_id=$2 limit 1', [user.userId, boardId]);
    const role = res.rows[0]?.role;
    if (role !== 'owner') throw new ForbiddenException('Requires owner');
    await this.redis.set(cacheKey, '1', 60);
    return true;
  }
}

