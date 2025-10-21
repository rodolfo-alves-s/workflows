import { Injectable, NotFoundException } from '@nestjs/common';
import { PgService } from '../infrastructure/pg.service';

@Injectable()
export class FieldsService {
  constructor(private readonly db: PgService) {}

  async list(boardId: string) {
    const r = await this.db.query<any>('select * from "BoardField" where board_id=$1 order by "order" asc, created_at asc', [boardId]);
    return r.rows;
  }

  async get(boardId: string, id: string) {
    const r = await this.db.query<any>('select * from "BoardField" where id=$1 and board_id=$2', [id, boardId]);
    if (r.rows.length === 0) throw new NotFoundException('Field not found');
    return r.rows[0]!;
  }

  async create(boardId: string, dto: any) {
    const r = await this.db.query<any>(
      'insert into "BoardField" (board_id, display_name, data_type, source_type, "order", visible_in_all_phases, config_json) values ($1,$2,$3,$4,$5,$6,$7) returning *',
      [boardId, dto.displayName, dto.dataType, dto.sourceType ?? 'manual', dto.order ?? 0, dto.visibleInAllPhases ?? true, dto.configJson ?? null],
    );
    return r.rows[0]!;
  }

  async update(boardId: string, id: string, dto: any) {
    const cur = await this.get(boardId, id);
    const r = await this.db.query<any>(
      'update "BoardField" set display_name=$1, data_type=$2, source_type=$3, "order"=$4, visible_in_all_phases=$5, config_json=$6 where id=$7 and board_id=$8 returning *',
      [dto.displayName ?? cur.display_name, dto.dataType ?? cur.data_type, dto.sourceType ?? cur.source_type, dto.order ?? cur.order, dto.visibleInAllPhases ?? cur.visible_in_all_phases, dto.configJson ?? cur.config_json, id, boardId],
    );
    return r.rows[0]!;
  }

  async remove(boardId: string, id: string) {
    const r = await this.db.query('delete from "BoardField" where id=$1 and board_id=$2', [id, boardId]);
    if (r.rowCount === 0) throw new NotFoundException('Field not found');
    return { ok: true };
  }

  // Options
  async listOptions(fieldId: string) {
    const r = await this.db.query<any>('select * from "BoardFieldOption" where field_id=$1 order by "order" asc, created_at asc', [fieldId]);
    return r.rows;
  }
  async createOption(fieldId: string, dto: any) {
    const r = await this.db.query<any>('insert into "BoardFieldOption" (field_id, value, color, "order") values ($1,$2,$3,$4) returning *', [fieldId, dto.value, dto.color ?? null, dto.order ?? 0]);
    return r.rows[0]!;
  }
  async updateOption(fieldId: string, id: string, dto: any) {
    const cur = await this.db.query<any>('select * from "BoardFieldOption" where id=$1 and field_id=$2', [id, fieldId]);
    if (cur.rows.length === 0) throw new NotFoundException('Option not found');
    const c = cur.rows[0]!;
    const r = await this.db.query<any>('update "BoardFieldOption" set value=$1, color=$2, "order"=$3 where id=$4 and field_id=$5 returning *', [dto.value ?? c.value, dto.color ?? c.color, dto.order ?? c.order, id, fieldId]);
    return r.rows[0]!;
  }
  async removeOption(fieldId: string, id: string) {
    const r = await this.db.query('delete from "BoardFieldOption" where id=$1 and field_id=$2', [id, fieldId]);
    if (r.rowCount === 0) throw new NotFoundException('Option not found');
    return { ok: true };
  }

  // Visibility
  async listVisibility(fieldId: string) {
    const r = await this.db.query<any>('select v.id, v.phase_id from "BoardFieldPhaseVisibility" v where v.field_id=$1', [fieldId]);
    return r.rows;
  }
  async addVisibility(fieldId: string, phaseId: string) {
    const r = await this.db.query<any>('insert into "BoardFieldPhaseVisibility" (field_id, phase_id) values ($1,$2) on conflict do nothing returning *', [fieldId, phaseId]);
    return r.rows[0] ?? { ok: true };
  }
  async removeVisibility(fieldId: string, visibilityId: string) {
    const r = await this.db.query<any>('delete from "BoardFieldPhaseVisibility" where id=$1 and field_id=$2', [visibilityId, fieldId]);
    if (r.rowCount === 0) throw new NotFoundException('Visibility not found');
    return { ok: true };
  }
}
