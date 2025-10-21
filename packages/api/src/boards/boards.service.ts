import { Injectable, NotFoundException } from '@nestjs/common';
import { PgService } from '../infrastructure/pg.service';

@Injectable()
export class BoardsService {
  constructor(private readonly db: PgService) {}

  async create(tenantId: string, userId: string, name: string, scopeDomainId: string, description?: string) {
    const b = await this.db.query<{ id: string }>(
      'insert into "Board" (tenant_id, name, scope_domain_id, description) values ($1,$2,$3,$4) returning id',
      [tenantId, name, scopeDomainId, description ?? null],
    );
    const id = b.rows[0]?.id!;
    await this.db.query('insert into "BoardMembership" (user_id, board_id, role) values ($1,$2,$3)', [userId, id, 'owner']);
    return { id, name, scopeDomainId, description: description ?? null };
  }

  async listForUser(userId: string) {
    const res = await this.db.query(
      'select b.id, b.name, b.scope_domain_id, b.description from "Board" b join "BoardMembership" m on m.board_id=b.id where m.user_id=$1 order by b.created_at desc',
      [userId],
    );
    return res.rows;
  }

  async get(id: string): Promise<{ id: string; name: string; scope_domain_id: string; description: string | null }> {
    const res = await this.db.query<{ id: string; name: string; scope_domain_id: string; description: string | null }>('select id, name, scope_domain_id, description from "Board" where id=$1', [id]);
    if (res.rows.length === 0) throw new NotFoundException('Board not found');
    return res.rows[0]!;
  }

  async update(id: string, name?: string, scopeDomainId?: string, description?: string | null) {
    const curr = await this.get(id);
    const n = name ?? curr.name;
    const s = scopeDomainId ?? curr.scope_domain_id;
    const d = description !== undefined ? description : curr.description;
    const r = await this.db.query<{ id: string; name: string; scope_domain_id: string; description: string | null }>('update "Board" set name=$1, scope_domain_id=$2, description=$3 where id=$4 returning id, name, scope_domain_id, description', [n, s, d, id]);
    return r.rows[0]!;
  }

  async remove(id: string) {
    const r = await this.db.query('delete from "Board" where id=$1', [id]);
    if (r.rowCount === 0) throw new NotFoundException('Board not found');
    return { ok: true };
  }

  // Memberships
  async listMembers(boardId: string) {
    const r = await this.db.query('select id, user_id, role, created_at from "BoardMembership" where board_id=$1', [boardId]);
    return r.rows;
  }
  async addMember(boardId: string, userId: string, role: string) {
    const r = await this.db.query('insert into "BoardMembership" (user_id, board_id, role) values ($1,$2,$3) returning id, user_id, role', [userId, boardId, role]);
    return r.rows[0];
  }
  async updateMember(id: string, role: string) {
    const r = await this.db.query('update "BoardMembership" set role=$1 where id=$2 returning id, user_id, role', [role, id]);
    if (r.rows.length === 0) throw new NotFoundException('Membership not found');
    return r.rows[0];
  }
  async removeMember(id: string) {
    const r = await this.db.query('delete from "BoardMembership" where id=$1', [id]);
    if (r.rowCount === 0) throw new NotFoundException('Membership not found');
    return { ok: true };
  }

  // Phases
  async listPhases(boardId: string) {
    const r = await this.db.query('select id, name, "order", movementPolicy, entry_conditions_json from "Phase" where board_id=$1 order by "order" asc', [boardId]);
    return r.rows;
  }
  async createPhase(boardId: string, name: string, order = 0, movementPolicy = 'free', entry?: any) {
    const r = await this.db.query<{ id: string; name: string; order: number; movementpolicy: string; entry_conditions_json: any }>(
      'insert into "Phase" (board_id, name, "order", movementPolicy, entry_conditions_json) values ($1,$2,$3,$4,$5) returning id, name, "order", movementPolicy, entry_conditions_json',
      [boardId, name, order, movementPolicy, entry ?? null],
    );
    return r.rows[0]!;
  }
  async updatePhase(id: string, name?: string, order?: number, movementPolicy?: string, entry?: any) {
    const curr = await this.db.query<{ id: string; name: string; order: number; movementpolicy: string; entry_conditions_json: any }>('select id, name, "order", movementPolicy, entry_conditions_json from "Phase" where id=$1', [id]);
    if (curr.rows.length === 0) throw new NotFoundException('Phase not found');
    const c = curr.rows[0]!;
    const r = await this.db.query<{ id: string; name: string; order: number; movementpolicy: string; entry_conditions_json: any }>(
      'update "Phase" set name=$1, "order"=$2, movementPolicy=$3, entry_conditions_json=$4 where id=$5 returning id, name, "order", movementPolicy, entry_conditions_json',
      [name ?? c.name, order ?? c.order, movementPolicy ?? c.movementpolicy, entry ?? c.entry_conditions_json, id],
    );
    return r.rows[0]!;
  }
  async removePhase(id: string) {
    const r = await this.db.query('delete from "Phase" where id=$1', [id]);
    if (r.rowCount === 0) throw new NotFoundException('Phase not found');
    return { ok: true };
  }
}
