# Plano de Tarefas de Engenharia (MVP): Projeto Workflows (v2.6)

Este plano descreve a construção passo-a-passo do nosso sistema. Cada tarefa deve ser executada na ordem, concluída inteiramente e testada antes de prosseguir.

**Legenda de Pacotes:**

- `[MONOREPO]`: Tarefas na raiz do projeto (configurações).
- `[SHARED]`: Tarefas no pacote `packages/shared`.
- `[API]`: Tarefas no pacote `packages/api`.
- `[WORKERS]`: Tarefas no pacote `packages/workers`.
- `[APP]`: Tarefas no pacote `packages/app`.
- `[DOCKER]`: Tarefas no arquivo `docker-compose.yml` e `Dockerfile`s.

---

## Época 0: Princípios de Engenharia, Qualidade e Fundação

**Objetivo:** Estabelecer a "barra de qualidade" do projeto e configurar todo o ferramental de desenvolvimento, desde o monorepo até o Docker.

- **Tarefa 0.1 [PRINCÍPIOS DE ENGENHARIA]:** (Diretriz para a LLM) Todo o código deve ser limpo, organizado e seguir os princípios SOLID. O código TypeScript deve ser fortemente tipado (evitar `any`).
- **Tarefa 0.2 [PRINCÍPIOS DE FRONTEND]:** (Diretriz para a LLM) A interface deve ser moderna, bonita, performática e fluida. A experiência no-code (ex: criação de campos, automações) deve ser _intuitiva_.
  - **Inspiração de Design:** Pipefy, ClickUp.
  - **Animação:** `framer-motion` DEVE ser usado para todas as transições de página, micro-interações e mudanças de estado (ex: drag-and-drop, abertura de modais) para que a UI pareça "viva" e "premium".
  - **Componentes:** `shadcn/ui` DEVE ser usado como biblioteca de componentes primária para garantir consistência visual e acessibilidade.
- **Tarefa 0.3 [MONOREPO]:** Inicializar o monorepo usando `pnpm workspaces`.
- **Tarefa 0.4 [MONOREPO]:** Criar as estruturas de pastas vazias para `packages/api`, `packages/app`, `packages/workers` e `packages/shared`.
- **Tarefa 0.5 [MONOREPO]:** Configurar `eslint` e `prettier` na raiz do monorepo, com regras estritas (ex: `eslint-plugin-simple-import-sort`) para forçar código limpo e organizado em todos os pacotes.
- **Tarefa 0.6 [SHARED]:** Adicionar `prisma` e `zod` como dependências.
- **Tarefa 0.7 [SHARED]:** Criar o arquivo `packages/shared/db/schema.dbml` e preenchê-lo com **todas** as tabelas do arquivo dbschema.md.
- **Tarefa 0.8 [SHARED]:** Gerar o `schema.prisma` a partir do `schema.dbml` e gerar o primeiro cliente Prisma (`prisma generate`).
- **Tarefa 0.9 [API]:** Inicializar um projeto NestJS em `packages/api`. Configurar para usar `eslint`/`prettier` e `tsconfig.json` do monorepo.
- **Tarefa 0.10 [WORKERS]:** Inicializar um projeto NestJS em `packages/workers`. Configurar para usar `eslint`/`prettier` e `tsconfig.json` do monorepo.
- **Tarefa 0.11 [APP]:** Inicializar um projeto Next.js (com TypeScript e Tailwind, use o template oferecido na cli) em `packages/app`. Configurar para usar `eslint`/`prettier` do monorepo.
- **Tarefa 0.12 [APP]:** Configurar o `tsconfig.json` do `packages/app` para usar aliases de importação (ex: `@/components/*`, `@/lib/*`, `@/hooks/*`).
- **Tarefa 0.13 [APP]:** Verificar e configurar `tailwindcss`.
- **Tarefa 0.14 [APP]:** Instalar e configurar `framer-motion`.
- **Tarefa 0.15 [APP]:** Instalar e configurar `shadcn/ui`. Fazer o `init` e criar os componentes base (ex: `button`, `input`, `dialog`).
- **Tarefa 0.16 [DOCKER]:** Criar o `docker-compose.yml` (conforme especificação DAS) com serviços para `db` (PostgreSQL), `cache` (Redis) e `broker` (Kafka).
- **Tarefa 0.17 [DOCKER]:** Executar `docker-compose up`. Validar que os três serviços de infraestrutura (DB, Cache, Kafka) estão rodando.
- **Tarefa 0.18 [API]:** Implementar um único endpoint de health check (`GET /health`) no `api` que tenta se conectar ao `db` e `cache`.
- **Tarefa 0.19 [DOCKER]:** Criar os `Dockerfile`s para `api`, `workers` e `app` e adicioná-los ao `docker-compose.yml`.
- **Tarefa 0.20 [DOCKER]:** Executar `docker-compose up --build`. Validar que todos os serviços (app, api, workers, db, cache, broker) iniciam e que você pode acessar o `GET /health` da API.

---

## Época 1: Autenticação e RBAC da Organização

**Objetivo:** Permitir que usuários se registrem, façam login e tenham papéis a nível de organização.

- **Tarefa 1.1 [API]:** Criar o `AuthModule`.
- **Tarefa 1.2 [API]:** Implementar `POST /auth/register` (cria `Tenant` e `User` 'admin') e `POST /auth/login`. Ambos devem retornar um JWT.
- **Tarefa 1.3 [API]:** Criar um `JwtAuthGuard` global e um endpoint `GET /auth/me` (protegido).
- **Tarefa 1.4 [API]:** Criar um `OrgAdminGuard` que verifica `request.user.organization_role === 'admin'`.
- **Tarefa 1.5 [APP]:** Criar as páginas `/login` e `/register`.
- **Tarefa 1.6 [APP]:** (Qualidade) As páginas de auth devem usar componentes `shadcn/ui` (Card, Input, Button, Label) e ter micro-interações (`framer-motion`) na submissão do formulário (ex: feedback de loading/erro).
- **Tarefa 1.7 [APP]:** Implementar a lógica de Roteamento Protegido (middleware do Next.js) e gerenciamento de estado de auth (ex: Zustand).

---

## Época 2: Painel do Admin (Configuração do Tenant)

**Objetivo:** Permitir que o `admin` configure os metadados de integração (Domínios, Propriedades, Webhooks).

- **Tarefa 2.1 [API]:** Implementar o CRUD completo para `Domain` (protegido por `OrgAdminGuard`).
- **Tarefa 2.2 [API]:** Implementar o CRUD completo para `Property` (aninhado sob `domain/:id`, protegido por `OrgAdminGuard`).
- **Tarefa 2.3 [API]:** Implementar o CRUD para `WebhookEndpoint` (protegido por `OrgAdminGuard`). Implementar criptografia para `auth_config_encrypted`.
- **Tarefa 2.4 [APP]:** Criar um layout de "Admin" (visível apenas para `admin`) com navegação lateral (`shadcn/ui`).
- **Tarefa 2.5 [APP]:** (Qualidade) Implementar a UI para o CRUD de `Domain` e `Property`. A UI deve ser _extremamente_ limpa e intuitiva, usando `shadcn/ui` (Table, Dialog, Button).
- **Tarefa 2.6 [APP]:** (Qualidade) Implementar a UI para o CRUD de `WebhookEndpoint`. O formulário deve ter um bom UX para lidar com a configuração de `authConfig` (ex: `select` para tipo de auth, `input` para segredo).

---

## Época 3: Criação do Board e RBAC (Nível do Board)

**Objetivo:** Permitir que usuários criem e gerenciem seus boards, fases e permissões de membros.

- **Tarefa 3.1 [API]:** Implementar `POST /boards` (Criar Board). O criador deve se tornar `owner` (via `BoardMembership`).
- **Tarefa 3.2 [API]:** Criar os Guards de Permissão de Board: `BoardOwnerGuard`, `BoardEditorGuard`, `BoardViewerGuard` (usar cache do Redis para performance).
- **Tarefa 3.3 [API]:** Implementar `GET /boards` (Listar), `GET /boards/:id` (View), `PUT /boards/:id` (Edit) e `DELETE /boards/:id` (Delete), protegendo-os com os Guards corretos.
- **Tarefa 3.4 [API]:** Implementar o CRUD para `BoardMembership` (Convidar, Atualizar, Remover membro). Proteger com `BoardOwnerGuard`.
- **Tarefa 3.5 [API]:** Implementar o CRUD para `Phase` (aninhado sob `/board/:boardId/phase`). Proteger com `BoardEditorGuard`. Salvar `order`, `movementPolicy`, `entry_conditions_json`.
- **Tarefa 3.6 [APP]:** Criar a UI de "Dashboard" para listar e criar `Boards`.
- **Tarefa 3.7 [APP]:** (Qualidade) A lista de boards deve ser um grid visualmente rico (`shadcn/ui Card`). O modal "Criar Board" deve ser animado com `framer-motion`.
- **Tarefa 3.8 [APP]:** Criar a UI principal do Board (ex: `/board/[boardId]`). A UI deve ser inspirada no Pipefy/ClickUp (layout de colunas).
- **Tarefa 3.9 [APP]:** (Qualidade) Implementar o CRUD de `Phase` (colunas) na UI do board. A reordenação das fases via drag-and-drop DEVE usar `framer-motion` para animações de re-layout fluidas.
- **Tarefa 3.10 [APP]:** Criar a UI de "Configurações do Board" para gerenciar `BoardMembership`, usando `shadcn/ui` (Tabs, Table, Dialog).

---

## Época 4: Configuração de Campos (No-Code Core)

**Objetivo:** Implementar o coração da experiência no-code: a criação e configuração de campos.

- **Tarefa 4.1 [API]:** Implementar o CRUD para `BoardField` (aninhado sob `/board/:boardId/field`). Proteger com `BoardEditorGuard`. Salvar `data_type`, `source_type`, `order`, `visible_in_all_phases`, `config_json`.
- **Tarefa 4.2 [API]:** Implementar o CRUD para `BoardFieldOption` (aninhado sob `.../field/:fieldId/option`). Proteger com `BoardEditorGuard`.
- **Tarefa 4.3 [API]:** Implementar o CRUD para `BoardFieldPhaseVisibility` (aninhado sob `.../field/:fieldId/visibility`). Proteger com `BoardEditorGuard`.
- **Tarefa 4.4 [APP]:** (Qualidade) Implementar a UI de "Configurações do Board > Campos". O botão "Adicionar Campo" deve ser o foco.
- **Tarefa 4.5 [APP]:** (Qualidade No-Code) Ao clicar em "Adicionar Campo", a UI deve ser _orientada ao tipo_. Mostrar uma seleção visual (com ícones) dos tipos do MVP: "Texto", "Numérico", "Sim/Não", "Seleção Única".
- **Tarefa 4.6 [APP]:** (Qualidade No-Code) Após escolher o tipo, a UI deve permitir a configuração (ex: "Nome do Campo", e um `select` para "Fonte do Dado: Manual ou API"). Toda essa experiência deve ser fluida, usando `shadcn/ui` (Dialog, Select, Input) e animada com `framer-motion`.
- **Tarefa 4.7 [APP]:** Implementar a UI para gerenciar `BoardFieldOption` (para campos `select`).
- **Tarefa 4.8 [APP]:** Implementar a UI de visibilidade de campo (ex: `switch` "Visível em todas as fases" que, quando desligado, mostra um `checklist` de fases).

---

## Época 5: Ingestão de Eventos e Feedback em Tempo Real

**Objetivo:** Implementar o pipeline de ingestão, processamento de campos `simple` e notificação da UI via WebSocket.

- **Tarefa 5.1 [API]:** Implementar o `EventModule` e o endpoint `POST /v1/event` (usar `ApiKeyGuard`, validar com Zod, publicar no Kafka `events.ingested`).
- **Tarefa 5.2 [WORKERS]:** Criar o `EventProcessor` (Worker 1) consumindo de `events.ingested`.
- **Tarefa 5.3 [WORKERS]:** Implementar a lógica do `EventProcessor`: 1. Salvar em `EventLog`. 2. Encontrar/Criar `Card`. 3. Atualizar `CardFieldState` para campos `simple`.
- **Tarefa 5.4 [API]:** Implementar o `WebsocketModule` (NestJS Gateway) com autenticação e sistema de "salas" (ex: `board:uuid-do-board`).
- **Tarefa 5.5 [WORKERS]:** Fazer o `EventProcessor` notificar a `API Gateway` (via Redis Pub/Sub) que um card foi atualizado.
- **Tarefa 5.6 [API]:** Fazer o `WebsocketModule` (ao receber a notificação) transmitir a atualização para a "sala" do board correta.
- **Tarefa 5.7 [APP]:** Conectar o cliente WebSocket (`socket.io-client`) e "entrar" na sala do board.
- **Tarefa 5.8 [APP]:** Na UI do Board, renderizar os `Card`s e seus campos.
- **Tarefa 5.9 [APP]:** (Qualidade) Quando um evento WebSocket atualizar um campo, a UI deve ter uma micro-interação sutil (ex: um "flash" de highlight no campo) usando `framer-motion`.

---

## Época 6: Interação Manual e Validação

**Objetivo:** Permitir que o usuário mova cards e preencha campos manuais, respeitando as regras de validação.

- **Tarefa 6.1 [API]:** Implementar `POST /cards/:id/field/:fieldId` (Preenchimento Manual). Proteger com `BoardEditorGuard`. Validar `source_type == 'manual'` e `data_type`. Atualizar `CardFieldState`.
- **Tarefa 6.2 [API]:** Ao final da T-6.1, publicar um job `ON_FIELD_UPDATE` no Kafka (`automation.jobs`).
- **Tarefa 6.3 [APP]:** (Qualidade) Implementar a UI de preenchimento de campos manuais nos cards (ex: `input`, `switch`, `select` de `shadcn`). A interação deve ser fluida.
- **Tarefa 6.4 [API]:** Implementar `POST /cards/:id/move` (Movimentação Manual). Proteger com `BoardEditorGuard`.
- **Tarefa 6.5 [API]:** Na `POST /cards/:id/move`, implementar a lógica de validação: 1. Checar `movementPolicy`. 2. Checar `entry_conditions_json` da fase de destino.
- **Tarefa 6.6 [API]:** Se a validação da T-6.5 falhar, retornar `400 Bad Request` com uma mensagem de erro clara. Se passar, atualizar `Card.current_phase_id` e publicar job `ON_PHASE_MOVE` no Kafka (`automation.jobs`).
- **Tarefa 6.7 [APP]:** Implementar o drag-and-drop de _cards_ (ex: `dnd-kit`).
- **Tarefa 6.8 [APP]:** (Qualidade) O drag-and-drop de cards deve ser _visualmente impressionante_. Usar `framer-motion` para as animações de "re-layout" dos cards na coluna e para a animação de "drop".
- **Tarefa 6.9 [APP]:** (Qualidade) Ao soltar um card, se a API retornar um erro de validação (T-6.6), a UI deve "rejeitar" o movimento (animando o card de volta à posição original) e mostrar um "Toast" (`shadcn/ui`) com a mensagem de erro.
- **Tarefa 6.10 [APP]:** Implementar a UI de configuração de `entry_conditions_json` ("Condições de Fase") nas Fases.

---

## Época 7: A Magia (Campos Computados e Automação)

**Objetivo:** Implementar o núcleo do valor do produto: recálculo e automação (movimentação e webhooks).

- **Tarefa 7.1 [WORKERS]:** Criar o `RecalculationEngine` (Worker 2) consumindo de `recalc.jobs`.
- **Tarefa 7.2 [WORKERS]:** Implementar a lógica do `RecalculationEngine` para as 5 operações do MVP (`SUM`, `COUNT`, `AVG`, `MIN`, `MAX`). Atualizar `CardFieldState`.
- **Tarefa 7.3 [WORKERS]:** Após a T-7.2, publicar um job `ON_FIELD_UPDATE` no Kafka (`automation.jobs`).
- **Tarefa 7.4 [WORKERS]:** Modificar o `EventProcessor` (Worker 1) para _também_ publicar no tópico `recalc.jobs`.
- **Tarefa 7.5 [API]:** Implementar o CRUD para `AutomationRule` (aninhado sob `/board/:boardId/automation`). Proteger com `BoardEditorGuard`.
- **Tarefa 7.6 [APP]:** (Qualidade No-Code) Implementar a UI de "Automações". Esta UI é _crítica_ e deve ser inspirada no Zapier/Pipefy.
- **Tarefa 7.7 [APP]:** (Qualidade No-Code) A UI deve ter um construtor visual "QUANDO / FAÇA" (WHEN/DO). Ex: "QUANDO [Trigger: Card for movido]" -> "CONDIÇÕES [Filtro: Para Fase 'Aprovado']" -> "FAÇA [Ação: Enviar Webhook 'X']". Usar `shadcn/ui` (Select, Combobox, Accordion) e `framer-motion` para tornar a experiência de construção de regras intuitiva.
- **Tarefa 7.8 [WORKERS]:** Criar o `AutomationEngine` (Worker 3) consumindo de `automation.jobs`.
- **Tarefa 7.9 [WORKERS]:** Implementar a lógica de `action_type: "MOVE_PHASE"` no Worker 3.
- **Tarefa 7.10 [WORKERS]:** Criar o `WebhookEngine` (Worker 4) consumindo de `webhook.jobs`.
- **Tarefa 7.11 [WORKERS]:** Implementar a lógica de `action_type: "SEND_WEBHOOK"` no Worker 3 (renderizar template e publicar no `webhook.jobs`).
- **Tarefa 7.12 [WORKERS]:** Implementar a lógica do Worker 4: 1. Fazer chamada HTTP. 2. Implementar **backoff exponencial** e lógica de retentativas. 3. Salvar o resultado no `WebhookSendLog`.
- **Tarefa 7.13 [SHARED]:** Definir os schemas Zod para `config_json` de `computed` e para `trigger_filter_json` e `action_config_json` das `AutomationRule`s.

---

## Época 8: Auditoria e Sincronização

**Objetivo:** Concluir o MVP com logs de auditoria e APIs de reconciliação.

- **Tarefa 8.1 [API/WORKERS]:** Implementar a lógica de escrita no `CardAuditLog` em _todos_ os serviços que alteram o estado do card (API `move`, API `field`, Worker 3 `move`).
- **Tarefa 8.2 [APP]:** (Qualidade) Criar a UI de "Atividade" (Log de Auditoria) dentro de um card. Deve ser uma timeline limpa e legível dentro de um `shadcn/ui` Dialog ou Drawer, mostrando o `User` (com avatar), a `description` e o `timestamp`.
- **Tarefa 8.3 [API]:** Implementar o endpoint `POST /v1/reconcile` (para forçar recálculo). Proteger com `OrgAdminGuard`.
- **Tarefa 8.4 [API]:** Implementar o endpoint `POST /v1/bulk_import` (para carga inicial). Proteger com `OrgAdminGuard`.
