# Documentação da API (Backend)

API RESTful desenvolvida com **Django 6** e **Django REST Framework (DRF)**, responsável pelas regras de negócio, controle de acesso baseado em papéis (RBAC), autenticação JWT e geração de relatórios em PDF.

---

## 1. Visão Geral e Acesso

- **URL Base (Local)**: `http://localhost:8000/`
- **Painel Django Admin**: `http://localhost:8000/admin/`
- **Autenticação**: Tokens JWT via cabeçalho HTTP:
  ```http
  Authorization: Bearer <access_token>
  ```

### Padrão CRUD dos ViewSets
Todos os recursos listados abaixo utilizam o `ModelViewSet` do DRF e oferecem suporte às operações padrão (respeitando as permissões do usuário):
- `GET /{recurso}/` — Lista registros (suporta busca com `?search=` nos ViewSets configurados).
- `POST /{recurso}/` — Cria um novo registro.
- `GET /{recurso}/{id}/` — Retorna os detalhes de um registro específico.
- `PUT /{recurso}/{id}/` ou `PATCH /{recurso}/{id}/` — Atualiza um registro.
- `DELETE /{recurso}/{id}/` — Remove um registro.

---

## 2. Endpoints por Módulo

> **Nota:** Os caminhos abaixo usam o prefixo `/api/` apenas como convenção de documentação; em execução local (`SCRIPT_NAME=/`), os endpoints respondem diretamente na raiz `http://localhost:8000/` (ex.: `http://localhost:8000/users/token/`).

### Autenticação e Usuários (`/users/`)

| Endpoint | Método(s) | Permissão | Descrição |
| :--- | :--- | :--- | :--- |
| `/api/users/token/` | `POST` | Público | Autentica com `email`, `password` e `totp_code` (quando 2FA estiver ativo), retornando `access` e `refresh`. |
| `/api/users/token/refresh/` | `POST` | Público | Renova o token `access` a partir de um `refresh` válido. |
| `/api/users/me/` | `GET` | Autenticado | Retorna os dados completos e o perfil do usuário autenticado. |
| `/api/users/change-password/` | `POST` | Autenticado | Altera a senha do próprio usuário autenticado. |
| `/api/users/password-reset/` | `POST` | Público | Envia e-mail com link assinado para redefinição de senha. |
| `/api/users/password-reset/confirm/` | `POST` | Público | Confirma a redefinição de senha usando `uid`, `token` e `new_password`. |
| `/api/users/2fa/setup/`, `/verify/`, `/disable/` | `POST` | `STAFF` | Configuração, ativação e desativação de 2FA TOTP (RFC 6238) com QR Code (`setup` exige desativar antes se já ativo). |
| `/api/users/audit-logs/` | `GET` | `STAFF` | Trilha de auditoria persistida (filtrável por `action`, `model_name`, `search` e paginável via `?page=`). |
| `/api/users/` | CRUD | `STAFF` (próprio usuário em `GET`/`PUT`/`PATCH /{id}/`) | Gerenciamento geral de contas de usuários (apenas `SUPERUSER` cria/altera/exclui contas `SUPERUSER`; autoexclusão bloqueada). |

---

### Gestão Escolar (`/api/school/`)

#### Recursos Principais (CRUD)

| Recurso | Endpoint Base | Leitura (`GET`) | Escrita (`POST`/`PUT`/`DELETE`) | Descrição |
| :--- | :--- | :--- | :--- | :--- |
| **Professores** | `/api/school/professors/` | `STAFF` | `STAFF` | Cadastro de professores. |
| **Matérias** | `/api/school/subjects/` | Autenticado | `STAFF` | Disciplinas escolares. |
| **Itinerários** | `/api/school/itineraries/` | Autenticado | `STAFF` | Itinerários formativos e grades curriculares. |
| **Turmas** | `/api/school/groups/` | Autenticado | `STAFF` | Turmas e séries escolares. |
| **Aulas** | `/api/school/lessons/` | Autenticado | `STAFF` | Horários e alocação de aulas por turma/professor. |
| **Planejamento Semanal** | `/api/school/weekly-plans/` | `PROFESSOR` (próprios) / `STAFF` | `PROFESSOR` (próprios) / `STAFF` | Planejamento semanal de conteúdo e objetivos de aula. |
| **Agenda** | `/api/school/agenda/` | Autenticado | `PROFESSOR` (escopo) / `STAFF` | Atividades, tarefas e lembretes das turmas (contagem de entregas anotada na query). |
| **Eventos** | `/api/school/events/` | Autenticado | `STAFF` | Eventos escolares e comunicados gerais. |
| **Inscrições em Eventos** | `/api/school/event-registrations/` | Autenticado (isolado) | `STAFF` | Registro de participação de alunos em eventos (alunos se inscrevem via `/events/{id}/register/`). |
| **Salas** | `/api/school/rooms/` | Autenticado | `STAFF` | Salas de aula e laboratórios. |
| **Reservas de Sala** | `/api/school/room-reservations/` | Autenticado | `PROFESSOR` (próprias) / `STAFF` | Agendamento de uso de salas por professores. |
| **Notificações** | `/api/school/notifications/` | Autenticado (próprias) | `STAFF` (`mark-read`/`preferences` pelo usuário) | Alertas e mensagens com confirmação de leitura (`read_at`) e envio em lote (`bulk_create`). |
| **Entregas de Trabalhos** | `/api/school/submissions/` | Autenticado (isolado) | `STUDENT` (envio) / `PROFESSOR` (avaliação) | Entregas de arquivos/links em atividades da agenda com nota e feedback. |
| **Reuniões de Pais** | `/api/school/meeting-slots/` | Autenticado | `PROFESSOR` (próprios slots) / `GUARDIAN` (reserva) | Horários de atendimento individual (`book` restrito a `GUARDIAN`/`STAFF` e `cancel`). |
| **Chamados à Secretaria** | `/api/school/tickets/` | Autenticado (próprios; `STAFF` vê todos) | Autenticado | Protocolos `SEC-YYYY-NNNN` com mensagens (`reply`) e status (`update-status`). |
| **Livros** | `/api/school/books/` | Autenticado | `STAFF` | Catálogo de livros didáticos e acervo. |
| **Registros Escolares** | `/api/school/schoolrecords/` | `STAFF` | `STAFF` | Histórico e registros administrativos escolares. |

#### Ações Especiais de `/api/school/`

| Endpoint | Método | Descrição |
| :--- | :--- | :--- |
| `/api/school/groups/{id}/get-lessons/` | `GET` | Grade semanal de aulas de uma turma específica. |
| `/api/school/groups/{id}/performance-report/` | `GET` | Relatório de desempenho acadêmico da turma. |
| `/api/school/groups/{id}/efficiency-analysis/?year=YYYY` | `GET` | Análise de eficiência (taxas de aprovação e evasão) da turma no ano informado. |
| `/api/school/agenda/pendents/` | `GET` | Lista apenas os itens futuros/pendentes da agenda. |
| `/api/school/events/pendents/` | `GET` | Lista apenas os próximos eventos escolares. |
| `/api/school/events/{id}/register/` e `/unregister/` | `POST` | Inscreve ou cancela a inscrição do aluno no evento. |
| `/api/school/events/{id}/participants/` | `GET` | Lista estudantes inscritos no evento (`PROFESSOR`/`STAFF`). |
| `/api/school/notifications/{id}/mark-read/` | `POST` | Marca uma notificação específica como lida registrando `read_at`. |
| `/api/school/notifications/mark-all-read/` | `POST` | Marca todas as notificações do usuário logado como lidas. |
| `/api/school/notifications/send/` e `/read-receipts/` | `POST`/`GET` | Envio manual em lote de comunicados (`PROFESSOR` limitado às próprias turmas) e confirmação de leitura (limite padrão de 50 lotes, `?limit=` até 200). |
| `/api/school/notifications/preferences/` | `GET`/`PATCH` | Preferências multicanal (E-mail, Web Push, WhatsApp) por tipo de alerta. |
| `/api/school/notifications/dispatch-alerts/` | `POST` | Dispara sob demanda os alertas automáticos de faltas/notas/mensalidades (`STAFF`). |
| `/api/school/global-search/?q=<termo>` | `GET` | Busca global unificada com isolamento RBAC (alimenta o `Ctrl+K`). |

---

### Alunos, Acadêmico e Financeiro (`/api/students/`)

#### Recursos Principais (CRUD)

| Recurso | Endpoint Base | Leitura (`GET`) | Escrita (`POST`/`PUT`/`DELETE`) | Descrição |
| :--- | :--- | :--- | :--- | :--- |
| **Alunos** | `/api/students/` | Autenticado | `STAFF` | Cadastro e dados cadastrais de estudantes. |
| **Notas** | `/api/students/grades/` | Autenticado | `PROFESSOR` | Avaliações e notas por disciplina e bimestre/etapa. |
| **Frequência** | `/api/students/presences/` | Autenticado | `PROFESSOR` | Registro de presença e faltas por aula/data. |
| **Responsáveis** | `/api/students/guardians/` | Autenticado | `STAFF` | Pais ou responsáveis legais vinculados aos alunos. |
| **Matrículas** | `/api/students/enrollments/` | Autenticado | `STAFF` | Vínculo de matrícula do aluno em turmas/anos letivos. |
| **Contratos** | `/api/students/contracts/` | Autenticado | `STAFF` | Contratos de prestação de serviços educacionais. |
| **Mensalidades** | `/api/students/tuitions/` | Autenticado | `STAFF` | Cobranças e controle de pagamento de mensalidades. |
| **Advertências** | `/api/students/warnings/` | Autenticado | `STAFF` | Registros disciplinares de advertência. |
| **Suspensões** | `/api/students/suspensions/` | Autenticado | `STAFF` | Registros disciplinares de suspensão. |

#### Relatórios, PDFs e Ações Especiais de `/api/students/`

| Endpoint | Método | Descrição |
| :--- | :--- | :--- |
| `/api/students/{id}/download-grades/` | `GET` | Gera e baixa o boletim de notas do aluno em **PDF**. |
| `/api/students/{id}/download-presence/` | `GET` | Gera e baixa o relatório de frequência do aluno em **PDF**. |
| `/api/students/{id}/academic-report/` | `GET` | Retorna o relatório acadêmico consolidado do aluno em **JSON**. |
| `/api/students/{id}/download-academic-report/` | `GET` | Gera e baixa o relatório acadêmico completo do aluno em **PDF**. |
| `/api/students/students-needing-attention/` | `GET` | Lista alunos em situação crítica de notas ou faltas. |
| `/api/students/efficiency-analysis/?year=YYYY` | `GET` | Análise global de aprovação e evasão escolar no ano informado. |
| `/api/students/presences/absence-report/` | `GET` | Relatório de alunos com índice de faltas superior a 25%. |
| `/api/students/contracts/{id}/download-contract/` | `GET` | Gera e baixa o contrato educacional em **PDF**. |
| `/api/students/tuitions/payment-history/?student_id={id}` | `GET` | Histórico de pagamentos de mensalidades do aluno. |
| `/api/students/tuitions/financial-report/?student_id={id}` | `GET` | Relatório financeiro do aluno em **JSON**. |
| `/api/students/{id}/student-card/` | `GET` | Dados e QR Code da carteirinha estudantil digital. |
| `/api/students/import-csv/` | `POST` | Importação em massa de alunos via CSV (`STAFF`). |
| `/api/students/export/?dataset=...&export_format=csv\|xlsx` | `GET` | Exportação em massa (CSV ou Excel `.xlsx`) de alunos, boletins, frequência e financeiro (`STAFF`). |
| `/api/students/tuitions/{id}/checkout/`, `/pay/`, `/download-receipt/` | `POST`/`GET` | Checkout **simulado** Pix/Boleto, liquidação automática (`CASH` restrito a `STAFF`; em produção requer integração de gateway/webhook) e recibo oficial em PDF. |
| `/api/students/enrollments/{id}/approve/`, `/reject/` e `/enrollment-documents/` | `POST`/CRUD | Rematrícula online com upload de documentos e aprovação pela secretaria. |
| `/api/students/absence-justifications/` (`approve`/`reject`) | CRUD/`POST` | Envio de justificativas/atestados médicos e abono de faltas pela secretaria. |
| `/api/students/declarations/` (`download` e `verify/{hash}/`) | CRUD/`GET` | Emissão de declarações oficiais em PDF com QR Code e validação pública sem login. |
| `/api/students/tuitions/download-financial-report/?student_id={id}` | `GET` | Gera e baixa o relatório financeiro do aluno em **PDF**. |

---

### Recursos e Empréstimos (`/api/resources/`)

| Recurso | Endpoint Base | Leitura (`GET`) | Escrita (`POST`/`PUT`/`DELETE`) | Descrição |
| :--- | :--- | :--- | :--- | :--- |
| **Recursos** | `/api/resources/` | Autenticado | `STAFF` | Patrimônio, equipamentos, computadores e materiais escolares. |
| **Empréstimos** | `/api/resources/loans/` | Autenticado | `STAFF` | Controle de retirada e devolução de recursos por alunos. |

---

## 3. Convenções Internas da API

- **Serializers Compactos**: Para evitar importações circulares e payloads excessivos em relacionamentos aninhados, cada `models.py` possui serializers completos (ex.: `GroupSerializer`) e versões compactas (ex.: `GroupCompactSerializer`) em `serializers.py`.
- **Geração de PDFs**: Centralizada em [`api/utils/pdfgen.py`](./utils/pdfgen.py), renderizando templates HTML localizados em [`api/templates/`](./templates/).
- **Parâmetros Comuns**:
  - `?search=<termo>` — Filtra resultados nos campos configurados em `search_fields` de cada ViewSet (campos de e-mail usam `user__email`).
  - `?page=<n>&page_size=<m>` — Paginação opt-in em qualquer endpoint de listagem (`OptionalPageNumberPagination`), mantendo retrocompatibilidade quando omitido.
  - `?compact=true` — Em `GET /students/`, usa `StudentListSerializer` sem `prefetch_related` pesado de notas/presenças/ocorrências.
  - **Filtros server-side**: `?group=` (`students`, `grades`, `presences`), `?student=` (`grades`, `presences`, `warnings`, `suspensions`, `absence-justifications`, `declarations`), `?subject=` / `?bimester=` / `?year=` (`grades`), `?date=` (`presences`).
- **Isolamento Estrito Docente**: Professores (`PROFESSOR`) visualizam e editam apenas turmas, disciplinas, alunos, responsáveis, notas, presenças, relatórios (`students-needing-attention`, `efficiency-analysis`) e inscrições/participantes de eventos vinculados às suas aulas (`api/school/scope.py`).

---

## 4. Comandos de Gerenciamento Locais (`manage.py`)

Comandos idempotentes voltados ao ambiente de desenvolvimento (bloqueados automaticamente quando `DEBUG=False`, salvo uso explícito de `--force`):

| Comando | Descrição |
| :--- | :--- |
| `uv run python manage.py ensure_dev_root` | Garante a criação do superusuário `root` local (`DEV_ROOT_EMAIL` / `DEV_ROOT_PASSWORD`, padrão `root@colegioexemplo.edu.br` / `root123`). Executado automaticamente por `./controller.sh setup`, `start` e `api`. |
| `uv run python manage.py seed_dev_data` | Popula o banco local com turmas, disciplinas, grade de aulas, múltiplos alunos (incluindo cenário de alerta de faltas > 25% e advertência), notas, presenças, eventos, agenda, salas, recursos, notificações, planejamentos e contas demo (`secretaria`, `professor`, `aluno` e `responsavel` `@colegioexemplo.edu.br`, senha `dev123`). Atalho: `./controller.sh seed`. |
| `uv run python manage.py run_alert_scheduler` | Executa periodicamente (`--interval`, `--once`, `--max-runs`) o comando `send_notifications` para alertas contínuos de faltas > 25%, notas baixas e mensalidades vencidas. |
