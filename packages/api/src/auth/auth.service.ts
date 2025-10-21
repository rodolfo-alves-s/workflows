import { Injectable } from '@nestjs/common';
import { PgService } from '../infrastructure/pg.service';
import { LoginDto, RegisterDto } from './auth.dto';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';

@Injectable()
export class AuthService {
  constructor(private readonly db: PgService) {}

  async getTenantBySecret(secret: string): Promise<{ id: string; name: string } | null> {
    const t = await this.db.query<{ id: string; name: string }>(
      'select id, name from "Tenant" where signup_secret = $1 limit 1',
      [secret],
    );
    return t.rows[0] ?? null;
  }

  async register(dto: RegisterDto): Promise<{ token: string }> {
    const { tenantSecret, email, name, password } = dto;
    const t = await this.db.query<{ id: string }>(
      'select id from "Tenant" where signup_secret = $1 limit 1',
      [tenantSecret],
    );
    const tenantId = t.rows[0]?.id;
    if (!tenantId) throw new Error('Invalid signup secret');
    const passwordHash = await bcrypt.hash(password, 10);
    const user = await this.db.query<{ id: string }>(
      'insert into "User" (tenant_id, email, name, password_hash, organization_role) values ($1, $2, $3, $4, $5) returning id',
      [tenantId, email, name ?? null, passwordHash, 'member'],
    );
    const userId = user.rows[0]?.id;
    if (!userId) throw new Error('Failed to create user');
    const token = this.signToken({ userId, tenantId, organization_role: 'member', email });
    return { token };
  }

  async login(dto: LoginDto): Promise<{ token: string }> {
    const { email, password } = dto;
    const existing = await this.db.query<{ id: string; tenant_id: string; organization_role: string; password_hash: string | null }>(
      'select id, tenant_id, organization_role, password_hash from "User" where email = $1 limit 1',
      [email],
    );
    if (existing.rows.length === 0) throw new Error('Invalid credentials');
    const row = existing.rows[0]!;
    if (!row.password_hash) throw new Error('Password not set for user');
    const ok = await bcrypt.compare(password, row.password_hash);
    if (!ok) throw new Error('Invalid credentials');
    const token = this.signToken({ userId: row.id, tenantId: row.tenant_id, organization_role: row.organization_role, email });
    return { token };
  }

  private signToken(payload: Record<string, any>): string {
    const secret = process.env.JWT_SECRET ?? 'dev-secret';
    return jwt.sign(payload, secret, { expiresIn: '7d' });
  }
}
