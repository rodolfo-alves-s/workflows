import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { Pool, QueryResult, QueryResultRow } from 'pg';

@Injectable()
export class PgService implements OnModuleInit, OnModuleDestroy {
  private pool!: Pool;

  async onModuleInit(): Promise<void> {
    const connectionString = process.env.DATABASE_URL ??
      'postgresql://workflows:workflows@localhost:5432/workflows?schema=public';
    this.pool = new Pool({ connectionString });
    await this.ensureSchema();
  }

  async onModuleDestroy(): Promise<void> {
    if (this.pool) await this.pool.end();
  }

  async query<T extends QueryResultRow = QueryResultRow>(text: string, params?: any[]): Promise<QueryResult<T>> {
    return this.pool.query<T>(text, params);
  }

  private async ensureSchema(): Promise<void> {
    // Minimal tables for auth (Tenant, User) without full constraints
    await this.pool.query(`
      create extension if not exists pgcrypto;
      create table if not exists "Tenant" (
        id uuid primary key default gen_random_uuid(),
        name varchar not null,
        api_key_hash varchar,
        signup_secret varchar unique default encode(gen_random_bytes(16), 'hex'),
        created_at timestamp not null default now()
      );
      create table if not exists "User" (
        id uuid primary key default gen_random_uuid(),
        tenant_id uuid references "Tenant"(id) not null,
        email varchar unique not null,
        name varchar,
        password_hash varchar,
        organization_role varchar not null default 'member',
        created_at timestamp not null default now()
      );
      -- Ensure new columns exist when upgrading from older dev schemas
      alter table if exists "Tenant" add column if not exists signup_secret varchar unique;
      alter table if exists "User" add column if not exists password_hash varchar;
      -- Ensure defaults for signup_secret
      alter table if exists "Tenant" alter column signup_secret set default encode(gen_random_bytes(16), 'hex');
      update "Tenant" set signup_secret = encode(gen_random_bytes(16), 'hex') where signup_secret is null;
      -- Admin epoch tables (subset)
      create table if not exists "Domain" (
        id uuid primary key default gen_random_uuid(),
        tenant_id uuid references "Tenant"(id) not null,
        display_name varchar not null,
        data_name varchar not null,
        primary_key_property_id uuid,
        created_at timestamp not null default now(),
        unique (tenant_id, data_name)
      );
      create table if not exists "Property" (
        id uuid primary key default gen_random_uuid(),
        domain_id uuid references "Domain"(id) on delete cascade not null,
        display_name varchar not null,
        data_name varchar not null,
        data_type varchar not null,
        reference_target_domain_id uuid references "Domain"(id),
        reference_target_property_id uuid references "Property"(id),
        reference_cardinality varchar default 'many_to_one',
        user_visible boolean not null default true,
        created_at timestamp not null default now(),
        unique (domain_id, data_name)
      );
      alter table if exists "Property" add column if not exists reference_cardinality varchar default 'many_to_one';
      alter table if exists "Property" add column if not exists user_visible boolean not null default true;
      create table if not exists "WebhookEndpoint" (
        id uuid primary key default gen_random_uuid(),
        tenant_id uuid references "Tenant"(id) on delete cascade not null,
        display_name varchar not null,
        target_url varchar not null,
        auth_config_encrypted text not null,
        created_at timestamp not null default now()
      );
      -- Boards
      create table if not exists "Board" (
        id uuid primary key default gen_random_uuid(),
        tenant_id uuid references "Tenant"(id) on delete cascade not null,
        name varchar not null,
        scope_domain_id uuid references "Domain"(id) not null,
        description text,
        created_at timestamp not null default now()
      );
      alter table if exists "Board" add column if not exists description text;
      create table if not exists "BoardMembership" (
        id uuid primary key default gen_random_uuid(),
        user_id uuid references "User"(id) on delete cascade not null,
        board_id uuid references "Board"(id) on delete cascade not null,
        role varchar not null,
        created_at timestamp not null default now(),
        unique (user_id, board_id)
      );
      create table if not exists "Phase" (
        id uuid primary key default gen_random_uuid(),
        board_id uuid references "Board"(id) on delete cascade not null,
        name varchar not null,
        "order" int not null default 0,
        movementPolicy varchar not null default 'free',
        entry_conditions_json jsonb,
        created_at timestamp not null default now()
      );
      -- Board fields
      create table if not exists "BoardField" (
        id uuid primary key default gen_random_uuid(),
        board_id uuid references "Board"(id) on delete cascade not null,
        display_name varchar not null,
        data_type varchar not null,
        source_type varchar not null default 'manual',
        "order" int not null default 0,
        visible_in_all_phases boolean not null default true,
        config_json jsonb,
        created_at timestamp not null default now()
      );
      create table if not exists "BoardFieldOption" (
        id uuid primary key default gen_random_uuid(),
        field_id uuid references "BoardField"(id) on delete cascade not null,
        value varchar not null,
        color varchar,
        "order" int not null default 0,
        created_at timestamp not null default now()
      );
      create table if not exists "BoardFieldPhaseVisibility" (
        id uuid primary key default gen_random_uuid(),
        field_id uuid references "BoardField"(id) on delete cascade not null,
        phase_id uuid references "Phase"(id) on delete cascade not null,
        unique (field_id, phase_id)
      );
    `);
  }
}
