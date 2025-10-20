# Especificação Mestra e Arquitetura v2.6: "Projeto Workflows"

## Data: 20 de Outubro de 2025

## Versão: 2.6

---

# PARTE 1: ESPECIFICAÇÃO TÉCNICA E FUNCIONAL (v2.6)

Esta seção define _o que_ o sistema faz (requisitos funcionais e de negócio).

## 1.0 Arquitetura de Entidades e Modelo de Dados Central

### 1.1 `Tenant`

- **Descrição:** A organização cliente. A raiz de todo isolamento de dados.

### 1.2 `User`

- **Descrição:** Usuários humanos que acessam a UI no-code.
- **Propriedade Chave:** `organization_role`
  - `admin`: Gerencia o `Tenant` (usuários, faturamento, API Keys), os metadados (`Domains`, `Properties`) e as integrações (`WebhookEndpoint`).
  - `member`: Usuário padrão. Pode criar boards e interagir com boards aos quais tem acesso.

### 1.3 `RBAC` (Role-Based Access Control)

O acesso é definido em dois níveis:

1.  **Nível de Organização (Tenant):**

    - **Admin (`User.organization_role == "admin"`):**
      - [API] Pode gerenciar (CRUD) `Domains`, `Properties` e `WebhookEndpoints`.
      - [API] Pode gerenciar `Users` (convidar, remover, alterar `organization_role`).
      - [API] Pode regenerar a `api_key` do `Tenant`.
    - **Member (`User.organization_role == "member"`):**
      - [API] Pode ler `Domains` e `Properties` (para configurar boards).
      - [API] _Não pode_ modificar metadados de integração.
      - [API] Pode criar novos `Boards` (tornando-se `Owner`).

2.  **Nível de Board (`BoardMembership.role`):**
    - **Owner:**
      - [API] Pode fazer tudo que o `Editor` faz.
      - [API] Pode gerenciar `BoardMembership` (convidar/remover/alterar `Editor`/`Viewer`).
      - [API] Pode deletar o `Board`.
    - **Editor:**
      - [API] Pode ler o `Board` e seus `Cards`.
      - [API] Pode configurar o `Board` (`Phases`, `BoardFields`, `AutomationRules`).
      - [API] Pode interagir (mover `Cards` - 7.1, preencher `manual` `Fields` - 7.3).
    - **Viewer:**
      - [API] Pode ler o `Board` e seus `Cards`.
      - [API] _Não pode_ configurar o `Board`.
      - [API] _Não pode_ interagir com `Cards` ou `Fields`.

### 1.4 `Domain` (Domínio)

- **Descrição:** A abstração de uma entidade de negócio do cliente (ex: "Pedido").
- **Restrição de Acesso:** Apenas `User.organization_role == "admin"` pode gerenciar (CRUD).
- **Contrato de Dados (Definição via API):**
  ```json
  {
    "displayName": "Pedido do Cliente",
    "dataName": "order",
    "primaryKeyProperty": "order_uuid"
  }
  ```
- **Ponto Crítico:** Todo `Domain` DEVE ter UMA e APENAS UMA `primaryKeyProperty` definida.

### 1.5 `Property` (Propriedade)

- **Descrição:** Um atributo de um `Domain` (ex: "Valor Bruto").
- **Restrição de Acesso:** Apenas `User.organization_role == "admin"` pode gerenciar (CRUD).
- **Contrato de Dados (Definição via API):**
  ```json
  {
    "displayName": "Valor Bruto",
    "dataName": "valor_bruto",
    "dataType": "number", // 'string', 'number', 'boolean', 'timestamp', 'foreignKey'
    "reference": {
      // Se dataType == 'foreignKey'
      "targetDomainDataName": "comprador",
      "targetPropertyDataName": "comprador_id_global"
    }
  }
  ```

### 1.6 `WebhookEndpoint` (Destino de Saída)

- **Descrição:** Um destino de API (endpoint) seguro, pré-configurado pelo Admin para enviar webhooks de saída.
- **Restrição de Acesso:** Apenas `User.organization_role == "admin"` pode gerenciar (CRUD).
- **Contrato de Dados (Definição via API):**
  ```json
  {
    "displayName": "Atualizar Status do Documento no ERP",
    "targetUrl": "[https://api.cliente.com/v1/update](https://api.cliente.com/v1/update)",
    "authConfig": {
      "type": "bearer",
      "secret": "..." // O 'secret' é write-only e criptografado
    }
  }
  ```
- **Segurança:** O `secret` em `authConfig` DEVE ser criptografado em repouso e nunca exposto em respostas de API.

## 2.0 Filosofia de UI/UX (MVP)

- **Referência de UX:** A experiência do usuário para criação de fases e campos deve se inspirar na fluidez e clareza de ferramentas líderes de mercado (ex: Pipefy, ClickUp).
- **Orientado ao Tipo:** A criação de um novo campo deve começar com o usuário escolhendo o _tipo de dado_ (ex: "Texto", "Número", "Seleção Única"), e só então definindo sua fonte (manual ou via API).

## 3.0 Estrutura do Board Kanban

### 3.1 `Board` e `BoardMembership`

- **Descrição:** O `Board` é o container do workflow. `BoardMembership` define a permissão (Owner, Editor, Viewer) de um `User` em um `Board`.

### 3.2 `Phase` (Fase)

- **Descrição:** As colunas de um `Board` (ex: "Lead", "Preparando").
- **Restrição de Acesso (Config):** Apenas `Owner` ou `Editor` do `Board` pode gerenciar (CRUD).
- **Propriedades Chave:**
  - **`"order"` (int):** A ordem de exibição da coluna (fase) no board, da esquerda para a direita.
  - `movementPolicy`: (`manual_and_auto`, `manual_only`, `auto_only`). Define _como_ um card pode sair ou entrar.
  - `entry_conditions_json`: Um `jsonb` que armazena regras de _validação_. Essas regras (ex: `campo "A" DEVE ESTAR preenchido`) **DEVEM** ser verdadeiras para que um card possa ser movido _manualmente_ para esta fase.

### 3.3 `Card`

- **Descrição:** Representa uma instância única do `scopeDomainDataName`.
- **Restrição de Acesso (Leitura):** `User` deve ser `Owner`, `Editor` ou `Viewer` do `Board`.

## 4.0 Configuração de Campos do Card (Refatorado)

### 4.1 `BoardField` (Definição de Campo)

- **Descrição:** A definição de um campo exibido no `Card`. Um campo agora é definido por seu _tipo de dado_ e sua _fonte_.
- **Restrição de Acesso (Config):** Apenas `Owner` ou `Editor` do `Board` pode gerenciar (CRUD).
- **Propriedades Chave:**
  - **`data_type`:** O tipo de dado do campo.
    - **MVP Suportado (para `source_type: 'manual'`):**
      - `string` (Renderizado como "Texto")
      - `number` (Renderizado como "Numérico")
      - `boolean` (Renderizado como "Sim/Não")
      - `select` (Renderizado como "Seleção Única")
    - **Tipos Adicionais (para `source_type: 'simple'` ou 'computed'):**
      - `timestamp` (ex: 'data_pagamento' vindo da API)
  - **`source_type`:** Como o campo é preenchido.
    - `manual`: Preenchido por um `User` na UI.
    - `simple`: Reflexo 1:1 de uma `Property` vinda da API.
    - `computed`: Agregação (1:N) de `Properties` vindas da API.
  - **`"order"` (int):** A ordem de exibição do campo no card, de cima para baixo.
  - **`visible_in_all_phases` (boolean):**
    - Se `true` (padrão): O campo é exibido em todas as fases.
    - Se `false`: O campo _só_ é exibido nas fases especificadas na tabela `BoardFieldPhaseVisibility` (4.2).
  - `config_json`: A configuração varia de acordo com o `source_type`.

### 4.2 `BoardFieldPhaseVisibility` (Nova Tabela)

- **Descrição:** Tabela de junção (N:N) que define _em quais fases_ um campo é visível, caso `BoardField.visible_in_all_phases` seja `false`.
- **Lógica de UI:** Ao renderizar um `Card` na `Phase` "X", a UI deve:
  1.  Buscar todos os `BoardField`s do board.
  2.  Filtrar essa lista para incluir:
      - Todos os campos onde `visible_in_all_phases == true`.
      - Todos os campos onde `visible_in_all_phases == false` E que tenham uma entrada em `BoardFieldPhaseVisibility` para a `Phase` "X".
- **Propriedades:** `board_field_id` (FK), `phase_id` (FK).

### 4.3 `BoardFieldOption`

- **Descrição:** Tabela para armazenar as opções de campos `data_type: 'select'`.
- **Propriedades:** `board_field_id` (FK), `label` (ex: "Aprovado"), `value` (ex: "aprovado"), `"order"`.

### 4.4 `Campo Computado` (Limites do MVP)

- **Operações Suportadas no MVP:** As únicas agregações permitidas (quando `source_type == 'computed'`) são:
  1.  `SUM` (Soma)
  2.  `COUNT` (Contagem)
  3.  `AVG` (Média)
  4.  `MIN` (Valor Mínimo)
  5.  `MAX` (Valor Máximo)

### 4.5 `CardFieldState` (Armazenamento de Valor)

- **Descrição:** Armazena o valor _atual_ de **TODOS** os campos de um card.
- **Propriedades:**
  - `current_value_string`: (Armazena `data_type: 'string'` e `data_type: 'select'`)
  - `current_value_numeric`: (Armazena `data_type: 'number'`)
  - `current_value_boolean`: (Armazena `data_type: 'boolean'` - o "Sim/Não")
  - `current_value_timestamp`: (Armazena `data_type: 'timestamp'`)
  - `current_value_jsonb`: (Para futuros tipos complexos, ex: `multiselect`)

## 5.0 Motor de Processamento de Eventos (Ingestão via API)

### 5.1 API de Ingestão de Eventos

- **Endpoint:** `POST /v1/event` (Autenticado via `api_key` do `Tenant`).
- **Lógica Imediata:** Validar, enfileirar (Kafka/Event Hubs) e retornar `202 Accepted`.

### 5.2 O Processador de Eventos (Worker 1)

- **Lógica:** Consome da fila de ingestão.
  1.  Identifica `Card(s)` afetados.
  2.  Persiste o evento no `EventLog`.
  3.  **Atualiza `CardFieldState`:** Para todos os campos `simple` afetados por este evento, atualiza seu `current_value_*`.
  4.  Dispara jobs para a `Fila de Recálculo`.
  5.  Dispara jobs para a `Fila de Automação` (para gatilhos `ON_EVENT_RECEIVE`).

## 6.0 Motor de Reação (Recálculo e Automação)

### 6.1 `Grafo de Dependência`

- **Tabela:** `CardFieldState`
- **Colunas Chave:** `current_value_*` e `contributing_records_pks` (para `computed`).

### 6.2 `Processo de Recálculo Delta (Worker 2)`

- **Lógica:** Consome da `Fila de Recálculo`.
  1.  Calcula deltas para campos `computed` (respeitando os filtros e a lista de operações do MVP 4.4).
  2.  Atualiza `CardFieldState` com o novo valor.
  3.  Dispara jobs para a `Fila de Automação` (para gatilhos `ON_FIELD_UPDATE`).

### 6.3 Motor de Automação (`AutomationRule`)

#### 6.3.1 Configuração (UI No-Code)

- **Restrição de Acesso (Config):** Apenas `Owner` ou `Editor` do `Board` pode gerenciar (CRUD).
- **Gatilho (Trigger):** `trigger_type`
  - `ON_EVENT_RECEIVE`: Um evento da API do cliente é recebido.
  - `ON_PHASE_MOVE`: Um card é movido _com sucesso_ para uma nova fase (manual ou auto).
  - `ON_FIELD_UPDATE`: Um campo (manual ou computado) é atualizado.
- **Ação (Action):** `action_type`
  - `MOVE_PHASE`: Move o card para outra fase.
  - `SEND_WEBHOOK`: Envia um evento de saída para a API do cliente.

#### 6.3.2 Roteamento Condicional (Exemplo do Usuário)

- **Cenário:** "se estiver preenchido com X vai para fase tal e se estiver preenchido com Y para a fase outra".
- **Solução:** Isso é implementado criando **duas `AutomationRule`s separadas**:
  1.  **Regra 1:**
      - `trigger_type`: `ON_FIELD_UPDATE`
      - `trigger_filter_json`: `{ "fieldId": "campo_analise", "newValue": "X" }`
      - `action_type`: `MOVE_PHASE`
      - `action_config_json`: `{ "targetPhaseDataName": "fase_tal" }`
  2.  **Regra 2:**
      - `trigger_type`: `ON_FIELD_UPDATE`
      - `trigger_filter_json`: `{ "fieldId": "campo_analise", "newValue": "Y" }`
      - `action_type`: `MOVE_PHASE`
      - `action_config_json`: `{ "targetPhaseDataName": "fase_outra" }`

#### 6.3.3 Processadores (Workers 3 e 4)

- **Processador de Automação (Worker 3):** Consome da `Fila de Automação`, avalia regras, e executa ações (`MOVE_PHASE`) ou enfileira jobs para o próximo worker.
- **Processador de Webhook (Worker 4):** Consome da `Fila de Webhooks`, faz chamadas HTTP para APIs externas com **retentativas (retries)** e registra o resultado no `WebhookSendLog`.

## 7.0 APIs de Interação Humana (UI)

- **Requisito Global:** Todos os endpoints nesta seção exigem um `User` autenticado e a verificação do `BoardMembership`.

### 7.1 API de Gerenciamento de Permissões

- **Endpoint:** `POST /v1/boards/{board_id}/members`
- **Lógica:** Verifica se o `User` é `Owner` do board. Se sim, permite gerenciar `BoardMembership`.

### 7.2 API de Movimentação Manual de Card

- **Endpoint:** `POST /v1/cards/{card_id}/move`
- **Payload:** `{ "targetPhaseId": "phase_uuid_xyz" }`
- **Lógica (Validação):**
  1.  Verificar Permissão (`Owner` ou `Editor`).
  2.  Verificar `movementPolicy` da fase de origem (não pode ser `auto_only`).
  3.  **Verificar `entry_conditions_json` da fase de destino.** Se as regras de validação falharem (ex: campo obrigatório não preenchido), rejeitar o movimento com `400 Bad Request` e uma mensagem clara.
  4.  Se tudo OK, mover o card e disparar o gatilho `ON_PHASE_MOVE`.

### 7.3 API de Preenchimento Manual de Campo

- **Endpoint:** `POST /v1/cards/{card_id}/fields/{board_field_id}`
- **Lógica:**
  1.  Verificar Permissão (`Owner` ou `Editor`).
  2.  Verificar se `BoardField.source_type` é `"manual"`.
  3.  Validar se o `value` no payload é compatível com o `BoardField.data_type` (ex: `value` é um booleano para `data_type: "boolean"`).
  4.  Atualizar `CardFieldState`.
  5.  Disparar o gatilho `ON_FIELD_UPDATE`.

## 8.0 Auditoria e Sincronização

### 8.1 `EventLog` (Log de Ingestão de Eventos)

- **Descrição:** Log bruto imutável de todos os eventos recebidos pela API.

### 8.2 `WebhookSendLog` (Log de Webhooks de Saída)

- **Descrição:** Log de cada tentativa de envio de um webhook de saída, incluindo status (Pending, Success, Retrying, Failed) e respostas da API do cliente.

### 8.3 `CardAuditLog` (Log de Auditoria do Card)

- **Descrição:** Histórico de todas as mudanças em um `Card`.
- **`event_type` (Enum):** `CREATED`, `MOVED`, `FIELD_UPDATED`, `WEBHOOK_TRIGGERED`, `MOVE_REJECTED`.
- **`source_type` (Enum):** `user`, `automation`, `event`, `computation`, `system_validation`.

### 8.4 Sincronização (Anti-Entropia)

- **Endpoints:** `POST /v1/bulk_import` (carga inicial) e `POST /v1/reconcile` (forçar recálculo).

---

# PARTE 2: ARQUITETURA DE SOFTWARE (DAS)

Esta seção define _como_ o sistema é construído (tecnologias e estrutura).

## 1.0 Visão Arquitetural e Princípios

### 1.1 A Metáfora Copernicana

"Workflows" (nosso nome de trabalho) funciona como um sistema heliocêntrico. Nós nos tornamos o "Sol" (o hub central), e os sistemas do cliente (ERP, CRM) se tornam "planetas" que orbitam ao nosso redor. Nós fornecemos a "Gravidade" (nosso motor de regras e automação) que define suas órbitas (workflows) e os torna visíveis e previsíveis.

### 1.2 Princípios de Arquitetura

1.  **Assíncrono por Padrão:** Nenhuma tarefa de CPU (cálculo, automação) deve bloquear o thread principal da API. Usamos o padrão "Recepcionista Rápido" (API) e "Cozinheiros Especialistas" (Workers).
2.  **Segurança de Tipos de Ponta a Ponta:** Usaremos TypeScript, Prisma e Zod para garantir que um tipo de dado seja o mesmo desde o Banco de Dados até a UI.
3.  **Estado Desacoplado:** A API principal é _stateless_. O estado é gerenciado pelo PostgreSQL e Cache (Redis).
4.  **Escalabilidade Horizontal:** A arquitetura deve permitir escalar os "Workers" de forma independente da API.
5.  **Desenvolvido para Auditoria:** Toda mudança de estado _deve_ gerar uma entrada imutável no `CardAuditLog`.

## 2.0 Stack Tecnológica Aprovada

| Camada             | Tecnologia                              | Propósito                                              |
| :----------------- | :-------------------------------------- | :----------------------------------------------------- |
| **Frontend**       | React (com TypeScript) + Next.js        | UI principal, construtor no-code.                      |
| **Estilo (UI)**    | Tailwind CSS + shadcn/ui                | Agilidade no desenvolvimento de componentes.           |
| **Estado (Front)** | React Query (Server) + Zustand (Client) | Caching de API e estado global da UI.                  |
| **Backend**        | NestJS (em Node.js / TypeScript)        | API Gateway e orquestração dos Workers.                |
| **ORM (DB)**       | Prisma                                  | Type-safety de banco de dados (gerado do DBML).        |
| **Validação**      | Zod                                     | Validação de payloads de API e `jsonb` internos.       |
| **Base de Dados**  | PostgreSQL                              | Fonte da verdade (DBML v2.6).                          |
| **Cache**          | Redis                                   | Cache de permissões (RBAC) e estado "quente" de cards. |
| **Event Stream**   | Apache Kafka (ou Azure Event Hubs)      | A "fila de comandas" (assincronismo).                  |
| **Real-Time**      | WebSockets (via NestJS Gateway)         | Sincronização da UI em tempo real.                     |
| **DevOps**         | Docker (com Docker Compose)             | Ambiente de desenvolvimento local unificado.           |

## 3.0 Arquitetura de Alto Nível (Componentes)

O sistema é composto por um conjunto de serviços desacoplados que se comunicam via APIs (REST/WebSocket) e um Barramento de Eventos (Kafka).

Sócio, entendido. Você quer o "manual de construção" completo, unificado e com os detalhes de setup local explícitos.

Aqui está. Este é o documento mestre, combinando a Especificação Funcional (v2.6), a Arquitetura de Software (DAS) e os detalhes do ambiente de desenvolvimento local com Docker, tudo em um único arquivo Markdown.
Markdown

# Especificação Mestra e Arquitetura v2.6: "Projeto Workflows"

## Data: 20 de Outubro de 2025

## Versão: 2.6

---

# PARTE 1: ESPECIFICAÇÃO TÉCNICA E FUNCIONAL (v2.6)

Esta seção define _o que_ o sistema faz (requisitos funcionais e de negócio).

## 1.0 Arquitetura de Entidades e Modelo de Dados Central

### 1.1 `Tenant`

- **Descrição:** A organização cliente. A raiz de todo isolamento de dados.

### 1.2 `User`

- **Descrição:** Usuários humanos que acessam a UI no-code.
- **Propriedade Chave:** `organization_role`
  - `admin`: Gerencia o `Tenant` (usuários, faturamento, API Keys), os metadados (`Domains`, `Properties`) e as integrações (`WebhookEndpoint`).
  - `member`: Usuário padrão. Pode criar boards e interagir com boards aos quais tem acesso.

### 1.3 `RBAC` (Role-Based Access Control)

O acesso é definido em dois níveis:

1.  **Nível de Organização (Tenant):**

    - **Admin (`User.organization_role == "admin"`):**
      - [API] Pode gerenciar (CRUD) `Domains`, `Properties` e `WebhookEndpoints`.
      - [API] Pode gerenciar `Users` (convidar, remover, alterar `organization_role`).
      - [API] Pode regenerar a `api_key` do `Tenant`.
    - **Member (`User.organization_role == "member"`):**
      - [API] Pode ler `Domains` e `Properties` (para configurar boards).
      - [API] _Não pode_ modificar metadados de integração.
      - [API] Pode criar novos `Boards` (tornando-se `Owner`).

2.  **Nível de Board (`BoardMembership.role`):**
    - **Owner:**
      - [API] Pode fazer tudo que o `Editor` faz.
      - [API] Pode gerenciar `BoardMembership` (convidar/remover/alterar `Editor`/`Viewer`).
      - [API] Pode deletar o `Board`.
    - **Editor:**
      - [API] Pode ler o `Board` e seus `Cards`.
      - [API] Pode configurar o `Board` (`Phases`, `BoardFields`, `AutomationRules`).
      - [API] Pode interagir (mover `Cards` - 7.1, preencher `manual` `Fields` - 7.3).
    - **Viewer:**
      - [API] Pode ler o `Board` e seus `Cards`.
      - [API] _Não pode_ configurar o `Board`.
      - [API] _Não pode_ interagir com `Cards` ou `Fields`.

### 1.4 `Domain` (Domínio)

- **Descrição:** A abstração de uma entidade de negócio do cliente (ex: "Pedido").
- **Restrição de Acesso:** Apenas `User.organization_role == "admin"` pode gerenciar (CRUD).
- **Contrato de Dados (Definição via API):**
  ```json
  {
    "displayName": "Pedido do Cliente",
    "dataName": "order",
    "primaryKeyProperty": "order_uuid"
  }
  ```
- **Ponto Crítico:** Todo `Domain` DEVE ter UMA e APENAS UMA `primaryKeyProperty` definida.

### 1.5 `Property` (Propriedade)

- **Descrição:** Um atributo de um `Domain` (ex: "Valor Bruto").
- **Restrição de Acesso:** Apenas `User.organization_role == "admin"` pode gerenciar (CRUD).
- **Contrato de Dados (Definição via API):**
  ```json
  {
    "displayName": "Valor Bruto",
    "dataName": "valor_bruto",
    "dataType": "number", // 'string', 'number', 'boolean', 'timestamp', 'foreignKey'
    "reference": {
      // Se dataType == 'foreignKey'
      "targetDomainDataName": "comprador",
      "targetPropertyDataName": "comprador_id_global"
    }
  }
  ```

### 1.6 `WebhookEndpoint` (Destino de Saída)

- **Descrição:** Um destino de API (endpoint) seguro, pré-configurado pelo Admin para enviar webhooks de saída.
- **Restrição de Acesso:** Apenas `User.organization_role == "admin"` pode gerenciar (CRUD).
- **Contrato de Dados (Definição via API):**
  ```json
  {
    "displayName": "Atualizar Status do Documento no ERP",
    "targetUrl": "[https://api.cliente.com/v1/update](https://api.cliente.com/v1/update)",
    "authConfig": {
      "type": "bearer",
      "secret": "..." // O 'secret' é write-only e criptografado
    }
  }
  ```
- **Segurança:** O `secret` em `authConfig` DEVE ser criptografado em repouso e nunca exposto em respostas de API.

## 2.0 Filosofia de UI/UX (MVP)

- **Referência de UX:** A experiência do usuário para criação de fases e campos deve se inspirar na fluidez e clareza de ferramentas líderes de mercado (ex: Pipefy, ClickUp).
- **Orientado ao Tipo:** A criação de um novo campo deve começar com o usuário escolhendo o _tipo de dado_ (ex: "Texto", "Número", "Seleção Única"), e só então definindo sua fonte (manual ou via API).

## 3.0 Estrutura do Board Kanban

### 3.1 `Board` e `BoardMembership`

- **Descrição:** O `Board` é o container do workflow. `BoardMembership` define a permissão (Owner, Editor, Viewer) de um `User` em um `Board`.

### 3.2 `Phase` (Fase)

- **Descrição:** As colunas de um `Board` (ex: "Lead", "Preparando").
- **Restrição de Acesso (Config):** Apenas `Owner` ou `Editor` do `Board` pode gerenciar (CRUD).
- **Propriedades Chave:**
  - **`"order"` (int):** A ordem de exibição da coluna (fase) no board, da esquerda para a direita.
  - `movementPolicy`: (`manual_and_auto`, `manual_only`, `auto_only`). Define _como_ um card pode sair ou entrar.
  - `entry_conditions_json`: Um `jsonb` que armazena regras de _validação_. Essas regras (ex: `campo "A" DEVE ESTAR preenchido`) **DEVEM** ser verdadeiras para que um card possa ser movido _manualmente_ para esta fase.

### 3.3 `Card`

- **Descrição:** Representa uma instância única do `scopeDomainDataName`.
- **Restrição de Acesso (Leitura):** `User` deve ser `Owner`, `Editor` ou `Viewer` do `Board`.

## 4.0 Configuração de Campos do Card (Refatorado)

### 4.1 `BoardField` (Definição de Campo)

- **Descrição:** A definição de um campo exibido no `Card`. Um campo agora é definido por seu _tipo de dado_ e sua _fonte_.
- **Restrição de Acesso (Config):** Apenas `Owner` ou `Editor` do `Board` pode gerenciar (CRUD).
- **Propriedades Chave:**
  - **`data_type`:** O tipo de dado do campo.
    - **MVP Suportado (para `source_type: 'manual'`):**
      - `string` (Renderizado como "Texto")
      - `number` (Renderizado como "Numérico")
      - `boolean` (Renderizado como "Sim/Não")
      - `select` (Renderizado como "Seleção Única")
    - **Tipos Adicionais (para `source_type: 'simple'` ou 'computed'):**
      - `timestamp` (ex: 'data_pagamento' vindo da API)
  - **`source_type`:** Como o campo é preenchido.
    - `manual`: Preenchido por um `User` na UI.
    - `simple`: Reflexo 1:1 de uma `Property` vinda da API.
    - `computed`: Agregação (1:N) de `Properties` vindas da API.
  - **`"order"` (int):** A ordem de exibição do campo no card, de cima para baixo.
  - **`visible_in_all_phases` (boolean):**
    - Se `true` (padrão): O campo é exibido em todas as fases.
    - Se `false`: O campo _só_ é exibido nas fases especificadas na tabela `BoardFieldPhaseVisibility` (4.2).
  - `config_json`: A configuração varia de acordo com o `source_type`.

### 4.2 `BoardFieldPhaseVisibility` (Nova Tabela)

- **Descrição:** Tabela de junção (N:N) que define _em quais fases_ um campo é visível, caso `BoardField.visible_in_all_phases` seja `false`.
- **Lógica de UI:** Ao renderizar um `Card` na `Phase` "X", a UI deve:
  1.  Buscar todos os `BoardField`s do board.
  2.  Filtrar essa lista para incluir:
      - Todos os campos onde `visible_in_all_phases == true`.
      - Todos os campos onde `visible_in_all_phases == false` E que tenham uma entrada em `BoardFieldPhaseVisibility` para a `Phase` "X".
- **Propriedades:** `board_field_id` (FK), `phase_id` (FK).

### 4.3 `BoardFieldOption`

- **Descrição:** Tabela para armazenar as opções de campos `data_type: 'select'`.
- **Propriedades:** `board_field_id` (FK), `label` (ex: "Aprovado"), `value` (ex: "aprovado"), `"order"`.

### 4.4 `Campo Computado` (Limites do MVP)

- **Operações Suportadas no MVP:** As únicas agregações permitidas (quando `source_type == 'computed'`) são:
  1.  `SUM` (Soma)
  2.  `COUNT` (Contagem)
  3.  `AVG` (Média)
  4.  `MIN` (Valor Mínimo)
  5.  `MAX` (Valor Máximo)

### 4.5 `CardFieldState` (Armazenamento de Valor)

- **Descrição:** Armazena o valor _atual_ de **TODOS** os campos de um card.
- **Propriedades:**
  - `current_value_string`: (Armazena `data_type: 'string'` e `data_type: 'select'`)
  - `current_value_numeric`: (Armazena `data_type: 'number'`)
  - `current_value_boolean`: (Armazena `data_type: 'boolean'` - o "Sim/Não")
  - `current_value_timestamp`: (Armazena `data_type: 'timestamp'`)
  - `current_value_jsonb`: (Para futuros tipos complexos, ex: `multiselect`)

## 5.0 Motor de Processamento de Eventos (Ingestão via API)

### 5.1 API de Ingestão de Eventos

- **Endpoint:** `POST /v1/event` (Autenticado via `api_key` do `Tenant`).
- **Lógica Imediata:** Validar, enfileirar (Kafka/Event Hubs) e retornar `202 Accepted`.

### 5.2 O Processador de Eventos (Worker 1)

- **Lógica:** Consome da fila de ingestão.
  1.  Identifica `Card(s)` afetados.
  2.  Persiste o evento no `EventLog`.
  3.  **Atualiza `CardFieldState`:** Para todos os campos `simple` afetados por este evento, atualiza seu `current_value_*`.
  4.  Dispara jobs para a `Fila de Recálculo`.
  5.  Dispara jobs para a `Fila de Automação` (para gatilhos `ON_EVENT_RECEIVE`).

## 6.0 Motor de Reação (Recálculo e Automação)

### 6.1 `Grafo de Dependência`

- **Tabela:** `CardFieldState`
- **Colunas Chave:** `current_value_*` e `contributing_records_pks` (para `computed`).

### 6.2 `Processo de Recálculo Delta (Worker 2)`

- **Lógica:** Consome da `Fila de Recálculo`.
  1.  Calcula deltas para campos `computed` (respeitando os filtros e a lista de operações do MVP 4.4).
  2.  Atualiza `CardFieldState` com o novo valor.
  3.  Dispara jobs para a `Fila de Automação` (para gatilhos `ON_FIELD_UPDATE`).

### 6.3 Motor de Automação (`AutomationRule`)

#### 6.3.1 Configuração (UI No-Code)

- **Restrição de Acesso (Config):** Apenas `Owner` ou `Editor` do `Board` pode gerenciar (CRUD).
- **Gatilho (Trigger):** `trigger_type`
  - `ON_EVENT_RECEIVE`: Um evento da API do cliente é recebido.
  - `ON_PHASE_MOVE`: Um card é movido _com sucesso_ para uma nova fase (manual ou auto).
  - `ON_FIELD_UPDATE`: Um campo (manual ou computado) é atualizado.
- **Ação (Action):** `action_type`
  - `MOVE_PHASE`: Move o card para outra fase.
  - `SEND_WEBHOOK`: Envia um evento de saída para a API do cliente.

#### 6.3.2 Roteamento Condicional (Exemplo do Usuário)

- **Cenário:** "se estiver preenchido com X vai para fase tal e se estiver preenchido com Y para a fase outra".
- **Solução:** Isso é implementado criando **duas `AutomationRule`s separadas**:
  1.  **Regra 1:**
      - `trigger_type`: `ON_FIELD_UPDATE`
      - `trigger_filter_json`: `{ "fieldId": "campo_analise", "newValue": "X" }`
      - `action_type`: `MOVE_PHASE`
      - `action_config_json`: `{ "targetPhaseDataName": "fase_tal" }`
  2.  **Regra 2:**
      - `trigger_type`: `ON_FIELD_UPDATE`
      - `trigger_filter_json`: `{ "fieldId": "campo_analise", "newValue": "Y" }`
      - `action_type`: `MOVE_PHASE`
      - `action_config_json`: `{ "targetPhaseDataName": "fase_outra" }`

#### 6.3.3 Processadores (Workers 3 e 4)

- **Processador de Automação (Worker 3):** Consome da `Fila de Automação`, avalia regras, e executa ações (`MOVE_PHASE`) ou enfileira jobs para o próximo worker.
- **Processador de Webhook (Worker 4):** Consome da `Fila de Webhooks`, faz chamadas HTTP para APIs externas com **retentativas (retries)** e registra o resultado no `WebhookSendLog`.

## 7.0 APIs de Interação Humana (UI)

- **Requisito Global:** Todos os endpoints nesta seção exigem um `User` autenticado e a verificação do `BoardMembership`.

### 7.1 API de Gerenciamento de Permissões

- **Endpoint:** `POST /v1/boards/{board_id}/members`
- **Lógica:** Verifica se o `User` é `Owner` do board. Se sim, permite gerenciar `BoardMembership`.

### 7.2 API de Movimentação Manual de Card

- **Endpoint:** `POST /v1/cards/{card_id}/move`
- **Payload:** `{ "targetPhaseId": "phase_uuid_xyz" }`
- **Lógica (Validação):**
  1.  Verificar Permissão (`Owner` ou `Editor`).
  2.  Verificar `movementPolicy` da fase de origem (não pode ser `auto_only`).
  3.  **Verificar `entry_conditions_json` da fase de destino.** Se as regras de validação falharem (ex: campo obrigatório não preenchido), rejeitar o movimento com `400 Bad Request` e uma mensagem clara.
  4.  Se tudo OK, mover o card e disparar o gatilho `ON_PHASE_MOVE`.

### 7.3 API de Preenchimento Manual de Campo

- **Endpoint:** `POST /v1/cards/{card_id}/fields/{board_field_id}`
- **Lógica:**
  1.  Verificar Permissão (`Owner` ou `Editor`).
  2.  Verificar se `BoardField.source_type` é `"manual"`.
  3.  Validar se o `value` no payload é compatível com o `BoardField.data_type` (ex: `value` é um booleano para `data_type: "boolean"`).
  4.  Atualizar `CardFieldState`.
  5.  Disparar o gatilho `ON_FIELD_UPDATE`.

## 8.0 Auditoria e Sincronização

### 8.1 `EventLog` (Log de Ingestão de Eventos)

- **Descrição:** Log bruto imutável de todos os eventos recebidos pela API.

### 8.2 `WebhookSendLog` (Log de Webhooks de Saída)

- **Descrição:** Log de cada tentativa de envio de um webhook de saída, incluindo status (Pending, Success, Retrying, Failed) e respostas da API do cliente.

### 8.3 `CardAuditLog` (Log de Auditoria do Card)

- **Descrição:** Histórico de todas as mudanças em um `Card`.
- **`event_type` (Enum):** `CREATED`, `MOVED`, `FIELD_UPDATED`, `WEBHOOK_TRIGGERED`, `MOVE_REJECTED`.
- **`source_type` (Enum):** `user`, `automation`, `event`, `computation`, `system_validation`.

### 8.4 Sincronização (Anti-Entropia)

- **Endpoints:** `POST /v1/bulk_import` (carga inicial) e `POST /v1/reconcile` (forçar recálculo).

---

# PARTE 2: ARQUITETURA DE SOFTWARE (DAS)

Esta seção define _como_ o sistema é construído (tecnologias e estrutura).

## 1.0 Visão Arquitetural e Princípios

### 1.1 A Metáfora Copernicana

"Workflows" (nosso nome de trabalho) funciona como um sistema heliocêntrico. Nós nos tornamos o "Sol" (o hub central), e os sistemas do cliente (ERP, CRM) se tornam "planetas" que orbitam ao nosso redor. Nós fornecemos a "Gravidade" (nosso motor de regras e automação) que define suas órbitas (workflows) e os torna visíveis e previsíveis.

### 1.2 Princípios de Arquitetura

1.  **Assíncrono por Padrão:** Nenhuma tarefa de CPU (cálculo, automação) deve bloquear o thread principal da API. Usamos o padrão "Recepcionista Rápido" (API) e "Cozinheiros Especialistas" (Workers).
2.  **Segurança de Tipos de Ponta a Ponta:** Usaremos TypeScript, Prisma e Zod para garantir que um tipo de dado seja o mesmo desde o Banco de Dados até a UI.
3.  **Estado Desacoplado:** A API principal é _stateless_. O estado é gerenciado pelo PostgreSQL e Cache (Redis).
4.  **Escalabilidade Horizontal:** A arquitetura deve permitir escalar os "Workers" de forma independente da API.
5.  **Desenvolvido para Auditoria:** Toda mudança de estado _deve_ gerar uma entrada imutável no `CardAuditLog`.

## 2.0 Stack Tecnológica Aprovada

| Camada             | Tecnologia                              | Propósito                                              |
| :----------------- | :-------------------------------------- | :----------------------------------------------------- |
| **Frontend**       | React (com TypeScript) + Next.js        | UI principal, construtor no-code.                      |
| **Estilo (UI)**    | Tailwind CSS + shadcn/ui                | Agilidade no desenvolvimento de componentes.           |
| **Estado (Front)** | React Query (Server) + Zustand (Client) | Caching de API e estado global da UI.                  |
| **Backend**        | NestJS (em Node.js / TypeScript)        | API Gateway e orquestração dos Workers.                |
| **ORM (DB)**       | Prisma                                  | Type-safety de banco de dados (gerado do DBML).        |
| **Validação**      | Zod                                     | Validação de payloads de API e `jsonb` internos.       |
| **Base de Dados**  | PostgreSQL                              | Fonte da verdade (DBML v2.6).                          |
| **Cache**          | Redis                                   | Cache de permissões (RBAC) e estado "quente" de cards. |
| **Event Stream**   | Apache Kafka (ou Azure Event Hubs)      | A "fila de comandas" (assincronismo).                  |
| **Real-Time**      | WebSockets (via NestJS Gateway)         | Sincronização da UI em tempo real.                     |
| **DevOps**         | Docker (com Docker Compose)             | Ambiente de desenvolvimento local unificado.           |

## 3.0 Arquitetura de Alto Nível (Componentes)

O sistema é composto por um conjunto de serviços desacoplados que se comunicam via APIs (REST/WebSocket) e um Barramento de Eventos (Kafka).

+-----------------------+
| Frontend (UI) |
| (React / Next.js) |
+----------+------------+
| (REST)
|  
 | (WebSocket)
v
+----------+------------+
| API Gateway |
| (NestJS) |
| (Recepcionista) |
+----------+------------+
|
| (Pub/Sub)
v
+-----------------------+ +-----------------------+
| Fila | ----> | Workers |
| (Kafka) | | (NestJS) |
| | | (Processadores) |
+-----------------------+ +----------+------------+
|
| (R/W)
v
+----------------+ +----------------+ +----------------+
| Cache (Redis) | | DB (Postgres) | | API Externa |
| (Permissões,UI)| | (State v2.6) | | (Cliente) |
+----------------+ +----------------+ +----------------+

### 3.1 Detalhe dos Componentes

#### 1. Frontend (App)

- **Responsabilidade:** Fornecer a UI no-code para Usuários (`User`).
- **Funções:** Renderizar Boards, Fases e Cards; permitir configuração (Drag-and-Drop) de Fases e Campos; receber atualizações em tempo real via **WebSockets**; enviar ações do usuário via **API REST**.

#### 2. API Gateway (API)

- **Responsabilidade:** O "Recepcionista". Ponto de entrada único.
- **Funções:**
  1.  **Autenticação:** Valida `api_key` (Tenant) ou `JWT` (User).
  2.  **Autorização (RBAC):** Verifica permissões (lendo de `BoardMembership`, cacheado no **Redis**).
  3.  **Ingestão (I/O Rápido):** Recebe `POST /v1/event`, valida, publica no **Kafka** e retorna `202 Accepted`.
  4.  **Ações de UI (I/O Rápido):** Recebe ações (ex: mover card), valida (incluindo `entry_conditions_json`), atualiza o **PostgreSQL** e dispara um job no **Kafka** (`automation.jobs`).
  5.  **Servidor WebSocket:** Transmite atualizações de estado para a UI.

#### 3. Message Broker (Kafka)

- **Responsabilidade:** O "Trilho de Comandas". Garante o desacoplamento.
- **Tópicos Principais (MVP):**
  - `events.ingested`: Fila de eventos brutos de ingestão.
  - `recalc.jobs`: Fila de jobs para o motor de recálculo (Worker 2).
  - `automation.jobs`: Fila de jobs para o motor de automação (Worker 3).
  - `webhook.jobs`: Fila de jobs para o motor de webhooks de saída (Worker 4).

#### 4. Workers (Processadores)

- **Implementação:** Recomendado como **um único app NestJS** que roda 4 "Consumidores" de Kafka (um para cada tópico/função).
- **Worker 1: `EventProcessor` (Consumidor de `events.ingested`)**
  - Pega o evento bruto.
  - Salva no `EventLog`.
  - Atualiza `CardFieldState` para campos `simple` (API 1:1).
  - Publica jobs em `recalc.jobs` e `automation.jobs`.
- **Worker 2: `RecalculationEngine` (Consumidor de `recalc.jobs`)**
  - Pega um job de recálculo.
  - Executa as queries de agregação (MVP: `SUM`, `COUNT`, `AVG`, `MIN`, `MAX`).
  - Atualiza `CardFieldState` (valor `computed` e `contributing_records_pks`).
  - Publica job em `automation.jobs` (para gatilhos `ON_FIELD_UPDATE`).
- **Worker 3: `AutomationEngine` (Consumidor de `automation.jobs`)**
  - Pega um job de automação (ex: "card X foi movido").
  - Avalia as `AutomationRule`s.
  - Se `action_type == "MOVE_PHASE"`: Move o card no DB.
  - Se `action_type == "SEND_WEBHOOK"`: Publica um job em `webhook.jobs`.
- **Worker 4: `WebhookEngine` (Consumidor de `webhook.jobs`)**
  - Pega um job de webhook.
  - Faz a chamada HTTP para a API Externa.
  - Salva o resultado em `WebhookSendLog`.
  - **Lógica de Retentativa:** Se a API do cliente falhar (5xx, Timeout), o worker re-enfileira o job com backoff exponencial.

## 4.0 Estrutura de Pastas e Arquivos (Monorepo)

Usaremos um **Monorepo** (gerenciado por `pnpm workspaces` ou `npm/yarn workspaces`) para maximizar o compartilhamento de código e tipos.

/projeto-Workflows/
├── .docker/
│ └── docker-compose.yml # Configuração do ambiente de dev local (Ver Seção 5.0)
│
├── packages/ # 🧠 O coração do monorepo
│
│ ├── app/ # 🌐 Frontend (Next.js)
│ │ ├── src/
│ │ ├── package.json
│ │ └── tsconfig.json
│
│ ├── api/ # 🛠️ Backend (NestJS API Gateway + WebSockets)
│ │ ├── src/
│ │ │ ├── modules/
│ │ │ │ ├── auth/ # Login, JWT, API Keys
│ │ │ │ ├── board/ # CRUD de Boards, Fases, Campos
│ │ │ │ ├── card/ # API de movimentação, preenchimento
│ │ │ │ ├── event/ # Endpoint de ingestão /v1/event
│ │ │ │ └── websocket/ # Gateway de WebSocket
│ │ │ ├── main.ts
│ │ │ └── app.module.ts
│ │ ├── package.json
│ │ └── tsconfig.json
│
│ ├── workers/ # ⚙️ Backend (NestJS Workers)
│ │ ├── src/
│ │ │ ├── consumers/
│ │ │ │ ├── event.processor.ts # Worker 1
│ │ │ │ ├── recalc.processor.ts # Worker 2
│ │ │ │ ├── automation.processor.ts # Worker 3
│ │ │ │ └── webhook.processor.ts # Worker 4
│ │ │ ├── main.ts
│ │ │ └── app.module.ts
│ │ ├── package.json
│ │ └── tsconfig.json
│
│ └── shared/ # 📦 Código compartilhado entre todos os pacotes
│ ├── src/
│ │ ├── db/
│ │ │ └── schema.dbml # 📊 NOSSO DBML (Fonte da Verdade - Ver Parte 4)
│ │ ├── prisma/ # Cliente Prisma (gerado do DBML)
│ │ ├── types/ # Tipos de dados, enums
│ │ └── validators/ # Schemas Zod
│ ├── package.json
│ └── tsconfig.json
│
├── package.json # 📦 Raiz do monorepo (gerencia workspaces)
└── tsconfig.base.json # ⚙️ Configuração base do TypeScript

---

# PARTE 3: AMBIENTE DE DESENVOLVIMENTO LOCAL (DOCKER)

Esta seção define _como_ um desenvolvedor executa o projeto localmente.

## 1.0 Filosofia

O desenvolvedor _nunca_ deve instalar PostgreSQL, Kafka ou Redis manualmente em sua máquina. O ambiente de desenvolvimento deve ser 100% provisionado pelo Docker.

**Fluxo de Trabalho do Desenvolvedor:**

1.  Instalar Docker Desktop.
2.  Clonar o repositório.
3.  Executar **um único comando** na raiz do projeto: `docker-compose up --build`.
4.  Aguardar o Docker construir as imagens e iniciar todos os serviços.
5.  O sistema completo (Frontend, API, Workers, DBs) estará rodando e conectado.

## 2.0 Exemplo de `docker-compose.yml`

Este arquivo deve ficar em `/.docker/docker-compose.yml` (ou na raiz).

```yaml
version: "3.8"

services:
  # 1. Banco de Dados
  db:
    image: postgres:15-alpine
    restart: always
    ports:
      - "5432:5432" # Expõe a porta do Postgres para debug local
    environment:
      POSTGRES_USER: workflows
      POSTGRES_PASSWORD: password
      POSTGRES_DB: workflows_db
    volumes:
      - postgres_data:/var/lib/postgresql/data # Persiste os dados do DB
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U workflows -d workflows_db"]
      interval: 10s
      timeout: 5s
      retries: 5

  # 2. Cache
  cache:
    image: redis:7-alpine
    restart: always
    ports:
      - "6379:6379" # Expõe a porta do Redis
    volumes:
      - redis_data:/data # Persiste os dados do cache

  # 3. Barramento de Eventos (Kafka)
  # Usamos uma imagem simples de Kafka com Zookeeper embutido para dev
  broker:
    image: bitnami/kafka:latest
    restart: always
    ports:
      - "9092:9092" # Expõe a porta do Kafka
    environment:
      # Configuração para rodar sem Zookeeper externo (modo KRaft)
      KAFKA_CFG_NODE_ID: 0
      KAFKA_CFG_PROCESS_ROLES: "controller,broker"
      KAFKA_CFG_LISTENERS: "PLAINTEXT://:9092,CONTROLLER://:9093"
      KAFKA_CFG_LISTENER_SECURITY_PROTOCOL_MAP: "CONTROLLER:PLAINTEXT,PLAINTEXT:PLAINTEXT"
      KAFKA_CFG_ADVERTISED_LISTENERS: "PLAINTEXT://localhost:9092" # Essencial para o NestJS se conectar
      KAFKA_CFG_INTER_BROKER_LISTENER_NAME: "PLAINTEXT"
      KAFKA_CFG_CONTROLLER_LISTENER_NAMES: "CONTROLLER"
      KAFKA_CFG_CONTROLLER_QUORUM_VOTERS: "0@broker:9093"
      BITNAMI_DEBUG: "true"
    volumes:
      - kafka_data:/bitnami/kafka

  # 4. API Gateway (NestJS)
  api:
    build:
      context: .. # Raiz do monorepo
      dockerfile: ./packages/api/Dockerfile # Assume um Dockerfile em /packages/api
    restart: always
    ports:
      - "3000:3000" # Expõe a API REST
    environment:
      DATABASE_URL: "postgresql://Workflows:password@db:5432/Workflows_db"
      REDIS_HOST: cache
      REDIS_PORT: 6379
      KAFKA_BROKER: "broker:9092"
      JWT_SECRET: "SECRET_LOCAL_NAO_USE_EM_PROD"
    depends_on:
      db:
        condition: service_healthy # Só sobe a API quando o DB estiver pronto
      cache:
        condition: service_started
      broker:
        condition: service_started

  # 5. Workers (NestJS)
  workers:
    build:
      context: ..
      dockerfile: ./packages/workers/Dockerfile
    restart: always
    environment:
      DATABASE_URL: "postgresql://Workflows:password@db:5432/Workflows_db"
      REDIS_HOST: cache
      REDIS_PORT: 6379
      KAFKA_BROKER: "broker:9092"
      # ... outras envs ...
    depends_on:
      - db
      - cache
      - broker

  # 6. Frontend (Next.js)
  app:
    build:
      context: ..
      dockerfile: ./packages/app/Dockerfile
    restart: always
    ports:
      - "80:3000" # Expõe o app na porta 80 (http://localhost)
    environment:
      NEXT_PUBLIC_API_URL: "http://localhost:3000"
      NEXT_PUBLIC_WEBSOCKET_URL: "ws://localhost:3000"
    depends_on:
      - api

# Volumes nomeados para persistir dados entre 'docker-compose down' e 'up'
volumes:
  postgres_data:
  redis_data:
  kafka_data:
```
