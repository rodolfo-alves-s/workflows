import { Injectable, NotFoundException } from '@nestjs/common';
import { PgService } from '../infrastructure/pg.service';
import { CreateDomainDto, UpdateDomainDto } from './domain.dto';

type DomainRow = {
  id: string;
  tenant_id: string;
  display_name: string;
  data_name: string;
  primary_key_property_id: string | null;
  created_at: Date;
};

@Injectable()
export class DomainService {
  constructor(private readonly db: PgService) {}

  async list(tenantId: string): Promise<DomainRow[]> {
    const res = await this.db.query<DomainRow>(
      'select id, tenant_id, display_name, data_name, primary_key_property_id, created_at from "Domain" where tenant_id = $1 order by created_at desc',
      [tenantId],
    );
    return res.rows;
  }

  async get(tenantId: string, id: string): Promise<DomainRow> {
    const res = await this.db.query<DomainRow>(
      'select id, tenant_id, display_name, data_name, primary_key_property_id, created_at from "Domain" where id = $1 and tenant_id = $2 limit 1',
      [id, tenantId],
    );
    if (res.rows.length === 0) throw new NotFoundException('Domain not found');
    return res.rows[0]!;
  }

  async create(tenantId: string, dto: CreateDomainDto): Promise<DomainRow> {
    const res = await this.db.query<DomainRow>(
      'insert into "Domain" (tenant_id, display_name, data_name) values ($1, $2, $3) returning id, tenant_id, display_name, data_name, primary_key_property_id, created_at',
      [tenantId, dto.displayName, dto.dataName],
    );
    return res.rows[0]!;
  }

  async update(tenantId: string, id: string, dto: UpdateDomainDto): Promise<DomainRow> {
    const existing = await this.get(tenantId, id);
    const displayName = dto.displayName ?? existing.display_name;
    const dataName = dto.dataName ?? existing.data_name;
    const primaryKey = dto.primaryKeyPropertyId ?? existing.primary_key_property_id;
    const res = await this.db.query<DomainRow>(
      'update "Domain" set display_name = $1, data_name = $2, primary_key_property_id=$3 where id = $4 and tenant_id = $5 returning id, tenant_id, display_name, data_name, primary_key_property_id, created_at',
      [displayName, dataName, primaryKey, id, tenantId],
    );
    return res.rows[0]!;
  }

  async remove(tenantId: string, id: string) {
    const res = await this.db.query('delete from "Domain" where id = $1 and tenant_id = $2', [id, tenantId]);
    if (res.rowCount === 0) throw new NotFoundException('Domain not found');
    return { ok: true };
  }

  async setPrimaryKey(tenantId: string, id: string, propertyId: string): Promise<DomainRow> {
    // ensure domain exists
    const dom = await this.get(tenantId, id);
    // ensure property belongs to domain
    const prop = await this.db.query<{ id: string }>('select id from "Property" where id=$1 and domain_id=$2 limit 1', [propertyId, id]);
    if (prop.rows.length === 0) throw new NotFoundException('Property not found in domain');
    const res = await this.db.query<DomainRow>('update "Domain" set primary_key_property_id=$1 where id=$2 and tenant_id=$3 returning id, tenant_id, display_name, data_name, primary_key_property_id, created_at', [propertyId, id, tenantId]);
    return res.rows[0]!;
  }
}
