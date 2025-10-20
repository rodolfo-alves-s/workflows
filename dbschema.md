// ---
// DBML (Database Markup Language) para o "Projeto Workflows"
// Versão da Especificação: 2.6 (Ordem e Visibilidade de Campos)
// ---

// ----------------------------------------
// Tabelas Centrais (Tenant e Autenticação)
// ----------------------------------------

Table Tenant {
id uuid [pk, default: `gen_random_uuid()`]
name varchar [not null]
api_key_hash varchar [not null, unique, note: 'Hash da API Key para autenticação de eventos de entrada']
created_at timestamp [default: `now()`, not null]
}

Table User {
id uuid [pk, default: `gen_random_uuid()`]
tenant_id uuid [ref: > Tenant.id, not null]
email varchar [unique, not null]
name varchar
organization_role varchar [not null, default: '"member"', note: '"admin", "member"']
created_at timestamp [default: `now()`, not null]
}

Table WebhookEndpoint {
id uuid [pk, default: `gen_random_uuid()`]
tenant_id uuid [ref: > Tenant.id, not null]
display_name varchar [not null]
target_url varchar [not null]
auth_config_encrypted text [not null, note: 'Armazena auth (Bearer, etc) de forma criptografada']
created_at timestamp [default: `now()`, not null]

indexes { (tenant_id) }
}

// ----------------------------------------
// Metadados do Cliente (Definição do Modelo)
// ----------------------------------------

Table Domain {
id uuid [pk, default: `gen_random_uuid()`]
tenant_id uuid [ref: > Tenant.id, not null]
display_name varchar [not null]
data_name varchar [not null]
primary_key_property_id uuid [ref: > Property.id]
created_at timestamp [default: `now()`, not null]

indexes { (tenant_id, data_name) [unique] }
}

Table Property {
id uuid [pk, default: `gen_random_uuid()`]
domain_id uuid [ref: > Domain.id, not null]
display_name varchar [not null]
data_name varchar [not null]
data_type varchar [not null, note: '"string", "number", "boolean", "timestamp", "foreignKey"']
reference_target_domain_id uuid [ref: > Domain.id]
reference_target_property_id uuid [ref: > Property.id]
created_at timestamp [default: `now()`, not null]

indexes { (domain_id, data_name) [unique] }
}

// ----------------------------------------
// Estrutura do Board Kanban e RBAC
// ----------------------------------------

Table Board {
id uuid [pk, default: `gen_random_uuid()`]
tenant_id uuid [ref: > Tenant.id, not null]
name varchar [not null]
scope_domain_id uuid [ref: > Domain.id, not null, note: 'Define o que cada Card é']
created_at timestamp [default: `now()`, not null]
}

Table BoardMembership {
id uuid [pk, default: `gen_random_uuid()`]
user_id uuid [ref: > User.id, not null]
board_id uuid [ref: > Board.id, not null]
role varchar [not null, note: '"owner", "editor", "viewer"']
created_at timestamp [default: `now()`, not null]

indexes { (user_id, board_id) [unique] }
}

Table Phase {
id uuid [pk, default: `gen_random_uuid()`]
board_id uuid [ref: > Board.id, not null]
name varchar [not null]
data_name varchar [not null]
"order" int [not null, default: 0, note: 'Ordem de exibição da fase no board (0, 1, 2...)']
movement_policy varchar [not null, default: '"manual_and_auto"', note: '"manual_and_auto", "manual_only", "auto_only"']
entry_conditions_json jsonb [note: 'JSON com regras de validação para ENTRADA manual nesta fase']
created_at timestamp [default: `now()`, not null]

indexes { (board_id, data_name) [unique] }
}

Table Card {
id uuid [pk, default: `gen_random_uuid()`]
board_id uuid [ref: > Board.id, not null]
current_phase_id uuid [ref: > Phase.id, not null]
scope_primary_key_value varchar [not null]
created_at timestamp [default: `now()`, not null]
updated_at timestamp [default: `now()`, not null]

indexes { (board_id, scope_primary_key_value) [unique] }
}

// ----------------------------------------
// Lógica de Campos e Automação
// ----------------------------------------

Table BoardField {
id uuid [pk, default: `gen_random_uuid()`]
board_id uuid [ref: > Board.id, not null]
display_name varchar [not null]

data_type varchar [not null, default: '"string"', note: 'MVP: "string", "number", "boolean", "select", "timestamp"']
source_type varchar [not null, default: '"manual"', note: '"manual", "simple" (API 1:1), "computed" (API 1:N)']

"order" int [not null, default: 0, note: 'Ordem de exibição do campo no card (0, 1, 2...)']

visible_in_all_phases boolean [not null, default: true, note: 'Se false, usa a tabela BoardFieldPhaseVisibility']

config_json jsonb [not null, note: 'Definição da fonte (simple/computed) ou tipo (manual)']
created_at timestamp [default: `now()`, not null]
}

// Tabela para opções de campos "select"
Table BoardFieldOption {
id uuid [pk, default: `gen_random_uuid()`]
board_field_id uuid [ref: > BoardField.id, not null]
label varchar [not null, note: 'O que o usuário vê (ex: "Em Andamento")']
value varchar [not null, note: 'O que é salvo (ex: "in_progress")']
"order" int [not null, default: 0]

indexes { (board_field_id, value) [unique] }
}

// Tabela N:N para visibilidade de campo por fase
Table BoardFieldPhaseVisibility {
id uuid [pk, default: `gen_random_uuid()`]
board_field_id uuid [ref: > BoardField.id, not null]
phase_id uuid [ref: > Phase.id, not null]

indexes {
(board_field_id, phase_id) [unique]
}
}

Table CardFieldState {
id uuid [pk, default: `gen_random_uuid()`]
card_id uuid [ref: > Card.id, not null]
board_field_id uuid [ref: > BoardField.id, not null]

current_value_numeric decimal
current_value_string text // Armazena "string" e "select"
current_value_boolean boolean // Armazena "boolean" (Sim/Não)
current_value_timestamp timestamp
current_value_jsonb jsonb // Para futuros tipos (ex: multiselect)

contributing_records_pks jsonb [note: 'Específico para "computed"']
updated_at timestamp [default: `now()`, not null]

indexes { (card_id, board_field_id) [unique] }
}

Table AutomationRule {
id uuid [pk, default: `gen_random_uuid()`]
board_id uuid [ref: > Board.id, not null]
display_name varchar [not null]

trigger_type varchar [not null, note: '"ON_EVENT_RECEIVE", "ON_PHASE_MOVE", "ON_FIELD_UPDATE"']
trigger_filter_json jsonb [not null]

action_type varchar [not null, note: '"MOVE_PHASE", "SEND_WEBHOOK"']
action_config_json jsonb [not null]

created_at timestamp [default: `now()`, not null]

indexes { (board_id) }
}

// ----------------------------------------
// Logs e Auditoria
// ----------------------------------------

Table EventLog {
id bigserial [pk]
tenant_id uuid [ref: > Tenant.id, not null]
domain_data_name varchar [not null]
primary_key_value varchar [not null]
full_object_json jsonb
event_timestamp timestamp [not null]
received_at timestamp [default: `now()`, not null]
processed_at timestamp

indexes { (tenant_id, domain_data_name, primary_key_value, event_timestamp) }
}

Table WebhookSendLog {
id bigserial [pk]
automation_rule_id uuid [ref: > AutomationRule.id]
webhook_endpoint_id uuid [ref: > WebhookEndpoint.id]
card_id uuid [ref: > Card.id]

status varchar [not null, note: '"PENDING", "SUCCESS", "RETRYING", "FAILED_FINAL"']
attempt_count int [not null, default: 0]
last_attempt_at timestamp

request_payload_jsonb
response_status_code int
response_body text

created_at timestamp [default: `now()`, not null]

indexes { (status, last_attempt_at) }
}

Table CardAuditLog {
id bigserial [pk]
card_id uuid [ref: > Card.id, not null]
timestamp timestamp [default: `now()`, not null]
event_type varchar [not null, note: '"CREATED", "MOVED", "FIELD_UPDATED", "WEBHOOK_TRIGGERED", "MOVE_REJECTED"']
description text [not null]

source_type varchar [not null, note: '"user", "automation", "event", "computation", "system_validation"']
source_user_id uuid [ref: > User.id]
source_automation_rule_id uuid [ref:S > AutomationRule.id]
source_event_log_id int8 [ref: > EventLog.id]
source_webhook_log_id int8 [ref: > WebhookSendLog.id]

indexes { (card_id, timestamp) }
}
