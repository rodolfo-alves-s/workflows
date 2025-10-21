import { Injectable, NotFoundException } from '@nestjs/common';
import { PgService } from '../infrastructure/pg.service';
import { CreateDomainDto, UpdateDomainDto } from './domain.dto';

@Injectable()
export class DomainService {
  constructor(private readonly db: PgService) {}

  async list(tenantId: string) {
    const res = await this.db.query(
      'select id, tenant_id, display_name, data_name, primary_key_property_id, created_at from "Domain" where tenant_id = $1 order by created_at desc',
      [tenantId],
    );
    return res.rows;
  }

  async get(tenantId: string, id: string) {
    const res = await this.db.query(
      'select id, tenant_id, display_name, data_name, primary_key_property_id, created_at from "Domain" where id = $1 and tenant_id = $2 limit 1',
      [id, tenantId],
    );
    if (res.rows.length === 0) throw new NotFoundException('Domain not found');
    return res.rows[0];
  }

  async create(tenantId: string, dto: CreateDomainDto) {
    const res = await this.db.query(
      'insert into "Domain" (tenant_id, display_name, data_name) values ($1, $2, $3) returning id, tenant_id, display_name, data_name, primary_key_property_id, created_at',
      [tenantId, dto.displayName, dto.dataName],
    );
    return res.rows[0];
  }

  async update(tenantId: string, id: string, dto: UpdateDomainDto) {
    const existing = await this.get(tenantId, id);
    const displayName = dto.displayName ?? existing.display_name;
    const dataName = dto.dataName ?? existing.data_name;
    const res = await this.db.query(
      'update "Domain" set display_name = $1, data_name = $2 where id = $3 and tenant_id = $4 returning id, tenant_id, display_name, data_name, primary_key_property_id, created_at',
      [displayName, dataName, id, tenantId],
    );
    return res.rows[0];
  }

  async remove(tenantId: string, id: string) {
    const res = await this.db.query('delete from "Domain" where id = $1 and tenant_id = $2', [id, tenantId]);
    if (res.rowCount === 0) throw new NotFoundException('Domain not found');
    return { ok: true };
  }
}

