import { Injectable, NotFoundException } from '@nestjs/common';
import { PgService } from '../infrastructure/pg.service';
import { CreatePropertyDto, UpdatePropertyDto } from './property.dto';

type PropertyRow = {
  id: string;
  domain_id: string;
  display_name: string;
  data_name: string;
  data_type: string;
  reference_target_domain_id: string | null;
  reference_target_property_id: string | null;
  reference_cardinality?: string | null;
  user_visible?: boolean;
  created_at: Date;
};

@Injectable()
export class PropertyService {
  constructor(private readonly db: PgService) {}

  private async assertDomainOwnedByTenant(domainId: string, tenantId: string): Promise<void> {
    const d = await this.db.query<{ id: string }>('select id from "Domain" where id = $1 and tenant_id = $2', [domainId, tenantId]);
    if (d.rows.length === 0) throw new NotFoundException('Domain not found');
  }

  async list(tenantId: string, domainId: string): Promise<PropertyRow[]> {
    await this.assertDomainOwnedByTenant(domainId, tenantId);
    const res = await this.db.query<PropertyRow>('select * from "Property" where domain_id = $1 order by display_name asc', [domainId]);
    return res.rows;
  }

  async get(tenantId: string, domainId: string, id: string): Promise<PropertyRow> {
    await this.assertDomainOwnedByTenant(domainId, tenantId);
    const res = await this.db.query<PropertyRow>('select * from "Property" where id = $1 and domain_id = $2 limit 1', [id, domainId]);
    if (res.rows.length === 0) throw new NotFoundException('Property not found');
    return res.rows[0]!;
  }

  async create(tenantId: string, domainId: string, dto: CreatePropertyDto): Promise<PropertyRow> {
    await this.assertDomainOwnedByTenant(domainId, tenantId);
    const res = await this.db.query<PropertyRow>(
      'insert into "Property" (domain_id, display_name, data_name, data_type, reference_target_domain_id, reference_target_property_id, reference_cardinality, user_visible) values ($1, $2, $3, $4, $5, $6, $7, $8) returning *',
      [domainId, dto.displayName, dto.dataName, dto.dataType, dto.referenceTargetDomainId ?? null, dto.referenceTargetPropertyId ?? null, dto.referenceCardinality ?? 'many_to_one', dto.userVisible ?? true],
    );
    return res.rows[0]!;
  }

  async update(tenantId: string, domainId: string, id: string, dto: UpdatePropertyDto): Promise<PropertyRow> {
    const existing = await this.get(tenantId, domainId, id);
    const displayName = dto.displayName ?? existing.display_name;
    const dataName = dto.dataName ?? existing.data_name;
    const dataType = dto.dataType ?? existing.data_type;
    const refDomain = dto.referenceTargetDomainId ?? existing.reference_target_domain_id;
    const refProp = dto.referenceTargetPropertyId ?? existing.reference_target_property_id;
    const userVisible = dto.userVisible ?? (existing as any).user_visible ?? true;
    const res = await this.db.query<PropertyRow>(
      'update "Property" set display_name=$1, data_name=$2, data_type=$3, reference_target_domain_id=$4, reference_target_property_id=$5, reference_cardinality=$6, user_visible=$7 where id=$8 and domain_id=$9 returning *',
      [displayName, dataName, dataType, refDomain, refProp, dto.referenceCardinality ?? (existing as any).reference_cardinality ?? 'many_to_one', userVisible, id, domainId],
    );
    return res.rows[0]!;
  }

  async remove(tenantId: string, domainId: string, id: string) {
    await this.assertDomainOwnedByTenant(domainId, tenantId);
    const res = await this.db.query('delete from "Property" where id = $1 and domain_id = $2', [id, domainId]);
    if (res.rowCount === 0) throw new NotFoundException('Property not found');
    return { ok: true };
  }
}
