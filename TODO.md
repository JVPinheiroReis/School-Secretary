# TODO — Roadmap de Features do School Secretary

> Legenda:
> - `[x]` **Implementado** (Backend + Frontend funcionando)
> - `[ ]` **`[Parcial]`** — Já implementado na API/Admin, mas ainda falta interface dedicada no Frontend (ou regra parcial)
> - `[ ]` **Não implementado**

---

## 1. Escopo Principal do Projeto

Baseado em [`docs/ESCOPO REAL DO PROJETO.pdf`](./docs/ESCOPO%20REAL%20DO%20PROJETO.pdf) e [`docs/Documento de Requisitos Projeto Fullstack.pdf`](./docs/Documento%20de%20Requisitos%20Projeto%20Fullstack.pdf).

### Autenticação, Conta e Segurança
- [x] Login com JWT, refresh automático de sessão e logout via cookies HTTP-only (`proxy.ts` + Route Handlers).
- [x] Controle de acesso baseado em papéis (`STUDENT`, `GUARDIAN`, `PROFESSOR`, `STAFF`, `SUPERUSER`).
- [x] Visualização de perfil e dados cadastrais do usuário logado (`/profile`).
- [x] Recuperação e redefinição de senha por e-mail (`/forgot-password`, `/reset-password` e `/users/password-reset/*`).
- [x] Alteração de senha pelo próprio usuário no Frontend (`/profile` → aba *Segurança* e `/users/change-password/`).
- [x] Cadastro e gestão de usuários diretamente no Frontend (`/users`, restrito a `STAFF`/`SUPERUSER`).
- [x] Isolamento estrito do professor para visualizar e editar apenas suas próprias turmas e disciplinas (`api/school/scope.py`).

### Gestão de Notas, Frequência e Desempenho Acadêmico
- [x] Visualização de notas por disciplina/bimestre no painel do aluno e download de boletim em PDF (`download-grades`).
- [x] Download de relatório de frequência/presença em PDF (`download-presence`) para aluno e responsável.
- [x] Consulta de grade de horários/aulas por turma (`/lessons`).
- [x] Lançamento e edição de notas no Frontend (`/diary`) para professor, secretaria e direção.
- [x] Registro de chamada (presença/falta) no Frontend (`/diary`) para professor, secretaria e direção.
- [x] Gráficos e relatórios de desempenho por aluno e por turma no Frontend (`/performance`, com Recharts).
- [x] Análise do impacto da presença na performance acadêmica com visualização gráfica (`/performance`).
- [x] Painel de identificação de alunos/áreas que precisam de atenção (`/performance`).
- [x] Alerta automático contínuo de faltas excessivas (> 25%) direcionado à coordenação (`STAFF`) com visualização dedicada (`/performance`), disparo automático via signals e comando recorrente `run_alert_scheduler`.

### Histórico Acadêmico e Ocorrências
- [x] Tela unificada de histórico acadêmico no Frontend (`/academic-record`) exibindo notas, faltas, advertências, suspensões e download de PDFs oficiais.
- [x] Gestão de advertências e suspensões no Frontend (`/academic-record`) para secretaria e direção (`STAFF`/`SUPERUSER`).

### Agenda Escolar, Eventos e Comunicação
- [x] Listagem da agenda escolar (`/agenda`) e mural de eventos (`/events`).
- [x] Planejamento semanal de aulas por turma/semana (`/week-planning`).
- [x] Caixa de entrada de notificações com marcação individual e em massa como lida (`/inbox`).
- [x] Calendário acadêmico visual (mensal/semanal) consolidando provas, feriados, entregas de trabalhos e eventos (`/events` e `/agenda`, via Schedule-X).
- [x] Criação/edição/exclusão de itens de agenda e eventos diretamente no Frontend (`/agenda` e `/events`).
- [x] Inscrição e cancelamento de alunos em eventos pelo Frontend com controle de vagas (`max_participants`) e lista de inscritos (`/events`).
- [x] Disparo automático de notificações para responsáveis sobre provas, trabalhos, atividades, faltas e ocorrências (signals em `api/school/signals.py`) e envio manual pela secretaria/professores (`/inbox`).

### Gestão de Materiais, Acervo e Espaços
- [x] Listagem de recursos escolares no Frontend (`/resources`).
- [x] Controle completo de empréstimos de recursos e livros no Frontend — retirada, devolução e atrasos (`/resources` → abas *Empréstimos* e *Acervo de Livros*).
- [x] Reserva de salas e laboratórios no Frontend com validação de conflito de horário (`/rooms`).

### Gestão Financeira, Matrículas e Contratos
- [x] Painel financeiro no Frontend com controle de mensalidades, histórico de pagamentos, filtro de inadimplentes e download do relatório financeiro em PDF (`/finance`).
- [x] Gestão e download de contratos educacionais em PDF pelo Frontend (`/enrollments` → aba *Contratos*).
- [x] Sistema de matrícula e rematrícula online para responsáveis no Frontend com **upload de documentos** (RG, comprovante de residência, histórico anterior) e aprovação pela secretaria (`/enrollments` e `/students/enrollment-documents/`).

### Relatórios e Análise Gerencial
- [x] Dashboard gerencial de eficiência escolar no Frontend com gráficos de **taxa de aprovação, reprovação, retenção e evasão** por turma e ano letivo (`/performance` → aba *Eficiência e Exportação*).

---

## 2. Features Extras Recomendadas

Funcionalidades complementares que combinam bem com o sistema e agregam alto valor em produção/portfólio.

### Operação Escolar no Dia a Dia
- [x] **Justificativa de faltas e atestados médicos**: envio de foto/PDF pelo responsável/estudante e aprovação/abono pela secretaria com histórico (`/academic-record` → aba *Justificativas*).
- [x] **Atividades e entregas de trabalhos**: anexar enunciados (PDF/links) na agenda e controlar entregas e avaliações feitas pelos alunos (`/agenda` e `/school/submissions/`).
- [x] **Agendamento de reuniões de pais**: professores e coordenação disponibilizam horários e responsáveis reservam atendimento individual (`/meetings` e `/school/meeting-slots/`).
- [x] **Declarações automáticas em PDF com QR Code de validação**: *Declaração de Matrícula*, *Declaração de Frequência* e *Quitação Anual* com rota pública `/verify/[hash]` para validar autenticidade.
- [x] **Carteirinha estudantil digital**: exibida no perfil do aluno (`/profile`) e no histórico (`/academic-record`) com matrícula, turma, validade e QR Code verificável.

### Comunicação e Engajamento
- [x] **Notificações multicanal (E-mail / Web Push / WhatsApp)** configuráveis por tipo de alerta (`/inbox` → aba *Canais* e `/school/notifications/preferences/`).
- [x] **Canal de chamados/mensagens com a secretaria**: protocolo interno (`SEC-YYYY-NNNN`) para solicitações de documentos e dúvidas de responsáveis (`/tickets` e `/school/tickets/`).
- [x] **Comunicados com confirmação de leitura**: rastreamento de responsáveis e alunos que já confirmaram leitura com carimbo de data/hora (`/inbox` → aba *Comunicados & Leitura*).

### Produtividade, Dados e Qualidade
- [x] **Importação e exportação em massa (CSV / Excel `.xlsx`)** para cadastro em lote de alunos (`/users`) e exportação de boletins, frequência, alunos e financeiro (`/performance` e `/students/export/`).
- [x] **Trilha de auditoria visual (Audit Log)**: persistência automática em banco (`AuditLog`) e visualização filtrável/paginada na UI (`/audit`) para criação, alteração e exclusão de notas, contratos, mensalidades, ocorrências e matrículas.
- [x] **Paginação, filtros avançados e busca global (`Ctrl+K`)** no Backend (`OptionalPageNumberPagination`, filtros por `?year=` e `/school/global-search/`) e Frontend (`CommandPalette`).
- [x] **Integração de pagamentos (Pix / Boleto simulado)** com geração de QR Code Pix/linha digitável, baixa automática de mensalidades e emissão de recibo oficial em PDF (`/finance`).
- [x] **Autenticação em dois fatores (2FA)** via TOTP (RFC 6238) com QR Code para contas `STAFF` e `SUPERUSER` (`/profile` → aba *Segurança* e desafio no login).
- [x] **Suporte a PWA (instalável no celular)** com Web App Manifest (`/manifest.webmanifest`), Service Worker (`/sw.js`) e metadados mobile.
- [x] **Testes End-to-End (E2E) com Playwright** cobrindo a jornada crítica (`login → lançamento de nota → visualização pelo aluno → download de PDF → carteirinha digital` e manifest PWA em `app/e2e/academic-journey.spec.ts`).
