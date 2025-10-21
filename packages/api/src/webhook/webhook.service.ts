import { Injectable, NotFoundException } from '@nestjs/common';
import { PgService } from '../infrastructure/pg.service';
import { CreateWebhookDto, UpdateWebhookDto } from './webhook.dto';
import { encryptJson, decryptJson } from './crypto.util';

type WebhookRow = {
  id: string;
  tenant_id: string;
  display_name: string;
  target_url: string;
  auth_config_encrypted: string;
  created_at: Date;
};

@Injectable()
export class WebhookService {
  constructor(private readonly db: PgService) {}

  async list(tenantId: string) {
    const res = await this.db.query<WebhookRow>(
      'select id, tenant_id, display_name, target_url, auth_config_encrypted, created_at from "WebhookEndpoint" where tenant_id = $1 order by created_at desc',
      [tenantId],
    );
    return res.rows.map((r) => ({
      id: r.id,
      displayName: r.display_name,
      targetUrl: r.target_url,
      hasAuthConfig: !!r.auth_config_encrypted,
      createdAt: r.created_at,
    }));
  }

  async get(tenantId: string, id: string, includeAuth = false) {
    const res = await this.db.query<WebhookRow>(
      'select * from "WebhookEndpoint" where id = $1 and tenant_id = $2 limit 1',
      [id, tenantId],
    );
    if (res.rows.length === 0) throw new NotFoundException('Webhook not found');
    const r = res.rows[0]!;
    return {
      id: r.id,
      displayName: r.display_name,
      targetUrl: r.target_url,
      hasAuthConfig: !!r.auth_config_encrypted,
      authConfig: includeAuth && r.auth_config_encrypted ? decryptJson(r.auth_config_encrypted) : undefined,
      createdAt: r.created_at,
    };
  }

  async create(tenantId: string, dto: CreateWebhookDto) {
    const enc = encryptJson(dto.authConfig ?? {});
    const res = await this.db.query<WebhookRow>(
      'insert into "WebhookEndpoint" (tenant_id, display_name, target_url, auth_config_encrypted) values ($1, $2, $3, $4) returning *',
      [tenantId, dto.displayName, dto.targetUrl, enc],
    );
    const r = res.rows[0]!;
    return { id: r.id, displayName: r.display_name, targetUrl: r.target_url, hasAuthConfig: true, createdAt: r.created_at };
  }

  async update(tenantId: string, id: string, dto: UpdateWebhookDto) {
    const current = await this.db.query<WebhookRow>('select * from "WebhookEndpoint" where id=$1 and tenant_id=$2', [id, tenantId]);
    if (current.rows.length === 0) throw new NotFoundException('Webhook not found');
    const c = current.rows[0]!;
    const display = dto.displayName ?? c.display_name;
    const url = dto.targetUrl ?? c.target_url;
    const enc = dto.authConfig !== undefined ? encryptJson(dto.authConfig ?? {}) : c.auth_config_encrypted;
    const res = await this.db.query<WebhookRow>(
      'update "WebhookEndpoint" set display_name=$1, target_url=$2, auth_config_encrypted=$3 where id=$4 and tenant_id=$5 returning *',
      [display, url, enc, id, tenantId],
    );
    const r = res.rows[0]!;
    return { id: r.id, displayName: r.display_name, targetUrl: r.target_url, hasAuthConfig: !!r.auth_config_encrypted, createdAt: r.created_at };
  }

  async remove(tenantId: string, id: string) {
    const res = await this.db.query('delete from "WebhookEndpoint" where id=$1 and tenant_id=$2', [id, tenantId]);
    if (res.rowCount === 0) throw new NotFoundException('Webhook not found');
    return { ok: true };
  }
}

