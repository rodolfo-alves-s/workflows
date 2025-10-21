import { Injectable } from '@nestjs/common';
import { PgService } from '../infrastructure/pg.service';
import { LoginDto, RegisterDto } from './auth.dto';
import jwt from 'jsonwebtoken';

@Injectable()
export class AuthService {
  constructor(private readonly db: PgService) {}

  async register(dto: RegisterDto): Promise<{ token: string }> {
    const { tenantName, email, name } = dto;
    const tenant = await this.db.query<{ id: string }>(
      'insert into "Tenant" (name, api_key_hash) values ($1, $2) returning id',
      [tenantName, null],
    );
    const tenantId = tenant.rows[0]?.id;
    if (!tenantId) {
      throw new Error('Failed to create tenant');
    }
    const user = await this.db.query<{ id: string }>(
      'insert into "User" (tenant_id, email, name, organization_role) values ($1, $2, $3, $4) on conflict (email) do update set tenant_id = excluded.tenant_id returning id',
      [tenantId, email, name ?? null, 'admin'],
    );
    const userId = user.rows[0]?.id;
    if (!userId) {
      throw new Error('Failed to upsert user');
    }
    const token = this.signToken({ userId, tenantId, organization_role: 'admin', email });
    return { token };
  }

  async login(dto: LoginDto): Promise<{ token: string }> {
    const { email } = dto;
    const existing = await this.db.query<{ id: string; tenant_id: string; organization_role: string }>(
      'select id, tenant_id, organization_role from "User" where email = $1 limit 1',
      [email],
    );
    if (existing.rows.length === 0) {
      // Auto-create minimal tenant/user pair for MVP login-only
      const t = await this.db.query<{ id: string }>('insert into "Tenant" (name) values ($1) returning id', ['Default']);
      const tenantId = t.rows[0]?.id;
      if (!tenantId) throw new Error('Failed to create tenant');
      const u = await this.db.query<{ id: string }>(
        'insert into "User" (tenant_id, email, organization_role) values ($1, $2, $3) returning id',
        [tenantId, email, 'member'],
      );
      const userId = u.rows[0]?.id;
      if (!userId) throw new Error('Failed to create user');
      const tokenNew = this.signToken({ userId, tenantId, organization_role: 'member', email });
      return { token: tokenNew };
    }
    const row = existing.rows[0];
    if (!row) throw new Error('User not found after query');
    const token = this.signToken({ userId: row.id, tenantId: row.tenant_id, organization_role: row.organization_role, email });
    return { token };
  }

  private signToken(payload: Record<string, any>): string {
    const secret = process.env.JWT_SECRET ?? 'dev-secret';
    return jwt.sign(payload, secret, { expiresIn: '7d' });
  }
}
