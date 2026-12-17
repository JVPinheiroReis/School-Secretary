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
- [ ] Recuperação e redefinição de senha por e-mail.
- [ ] Alteração de senha pelo próprio usuário no Frontend.
- [ ] `[Parcial]` Cadastro e gestão de usuários diretamente no Frontend (hoje apenas via API e Django Admin).
- [ ] `[Parcial]` Isolamento estrito do professor para visualizar e editar apenas suas próprias turmas e disciplinas.

### Gestão de Notas, Frequência e Desempenho Acadêmico
- [x] Visualização de notas por disciplina/bimestre no painel do aluno e download de boletim em PDF (`download-grades`).
- [x] Download de relatório de frequência/presença em PDF (`download-presence`) para aluno e responsável.
- [x] Consulta de grade de horários/aulas por turma (`/lessons`).
- [ ] `[Parcial]` Lançamento e edição de notas no Frontend para o professor (hoje apenas via API e Django Admin).
- [ ] `[Parcial]` Registro de chamada (presença/falta) no Frontend para o professor (hoje apenas via API e Django Admin).
- [ ] `[Parcial]` Gráficos e relatórios de desempenho por aluno e por turma no Frontend (endpoint `/school/groups/{id}/performance-report/` e Recharts já existem, mas falta tela dedicada).
- [ ] `[Parcial]` Análise do impacto da presença na performance acadêmica com visualização gráfica.
- [ ] `[Parcial]` Painel de identificação de alunos/áreas que precisam de atenção (endpoint `/students/students-needing-attention/` pronto na API, falta tela no Frontend).
- [ ] `[Parcial]` Alerta automático de faltas excessivas (> 25%) direcionado à coordenação (`STAFF`) com visualização dedicada (endpoint `/students/presences/absence-report/` e comando `send_notifications` existem na API, falta automação contínua e tela).

### Histórico Acadêmico e Ocorrências
- [ ] `[Parcial]` Tela unificada de histórico acadêmico no Frontend exibindo notas, faltas, advertências e suspensões (endpoint `/students/{id}/academic-report/` e PDF `/download-academic-report/` prontos na API).
- [ ] `[Parcial]` Gestão de advertências e suspensões no Frontend para secretaria/coordenação (hoje apenas via API e Django Admin).

### Agenda Escolar, Eventos e Comunicação
- [x] Listagem da agenda escolar (`/agenda`) e mural de eventos (`/events`).
- [x] Planejamento semanal de aulas por turma/semana (`/week-planning`).
- [x] Caixa de entrada de notificações com marcação individual e em massa como lida (`/inbox`).
- [ ] Calendário acadêmico visual (mensal/semanal) consolidando provas, feriados, entregas de trabalhos e eventos.
- [ ] `[Parcial]` Criação/edição de itens de agenda e eventos diretamente no Frontend (hoje apenas listagem; escrita via API/Admin).
- [ ] `[Parcial]` Inscrição de alunos em eventos pelo Frontend com controle de vagas (`max_participants`) e lista de inscritos (endpoint `/school/events/{id}/register/` pronto na API).
- [ ] `[Parcial]` Disparo automático de notificações para responsáveis sobre provas, trabalhos, atividades e ocorrências (e envio manual pela secretaria/professores).

### Gestão de Materiais, Acervo e Espaços
- [x] Listagem de recursos escolares no Frontend (`/resources`).
- [ ] `[Parcial]` Controle completo de empréstimos de recursos e livros no Frontend — retirada, devolução e atrasos (endpoints `/resources/loans/` e `/school/books/` prontos na API).
- [ ] `[Parcial]` Reserva de salas e laboratórios no Frontend com validação de conflito de horário (endpoints `/school/rooms/` e `/school/room-reservations/` prontos na API).

### Gestão Financeira, Matrículas e Contratos
- [ ] `[Parcial]` Painel financeiro no Frontend com controle de mensalidades, histórico de pagamentos, filtro de inadimplentes e download do relatório financeiro em PDF (endpoints `/students/tuitions/*` prontos na API).
- [ ] `[Parcial]` Gestão e download de contratos educacionais em PDF pelo Frontend (endpoints `/students/contracts/*` prontos na API).
- [ ] `[Parcial]` Sistema de matrícula e rematrícula online para responsáveis no Frontend com **upload de documentos** (RG, comprovante de residência, histórico anterior) e aprovação pela secretaria (model `Enrollment` existe na API, falta upload de arquivos e interface).

### Relatórios e Análise Gerencial
- [ ] `[Parcial]` Dashboard gerencial de eficiência escolar no Frontend com gráficos de **taxa de aprovação, reprovação e evasão** por turma e ano letivo (endpoints `/students/efficiency-analysis/` e `/school/groups/{id}/efficiency-analysis/` prontos na API).

---

## 2. Features Extras Recomendadas

Funcionalidades complementares que combinam bem com o sistema e agregam alto valor em produção/portfólio.

### Operação Escolar no Dia a Dia
- [ ] **Justificativa de faltas e atestados médicos**: envio de foto/PDF pelo responsável e aprovação/abono pela secretaria com histórico.
- [ ] **Atividades e entregas de trabalhos**: anexar enunciados (PDF/links) na agenda e controlar entregas feitas pelos alunos.
- [ ] **Agendamento de reuniões de pais**: professores e coordenação disponibilizam horários e responsáveis reservam atendimento individual.
- [ ] **Declarações automáticas em PDF com QR Code de validação**: *Declaração de Matrícula*, *Declaração de Frequência* e *Quitação Anual* com rota pública `/verify/<hash>` para validar autenticidade.
- [ ] **Carteirinha estudantil digital**: exibida no perfil do aluno com foto, matrícula, turma e QR Code.

### Comunicação e Engajamento
- [ ] **Notificações multicanal (E-mail / Web Push / WhatsApp)** configuráveis por tipo de alerta.
- [ ] **Canal de chamados/mensagens com a secretaria**: protocolo interno para solicitações de documentos e dúvidas de responsáveis.
- [ ] **Comunicados com confirmação de leitura**: rastrear quais responsáveis já visualizaram avisos importantes.

### Produtividade, Dados e Qualidade
- [ ] **Importação e exportação em massa (CSV / Excel)** para cadastro de alunos e exportação de boletins, frequência e financeiro.
- [ ] **Trilha de auditoria visual (Audit Log)**: persistir em banco e exibir na UI quem criou, alterou ou excluiu notas, contratos e mensalidades.
- [ ] **Paginação, filtros avançados e busca global (`Ctrl+K`)** no Backend e Frontend para suportar múltiplos anos letivos.
- [ ] **Integração de pagamentos (Pix / Boleto simulado ou gateway como Stripe/Asaas)** com baixa automática de mensalidades e recibo em PDF.
- [ ] **Autenticação em dois fatores (2FA)** para contas `STAFF` e `SUPERUSER`.
- [ ] **Suporte a PWA (instalável no celular)** para acesso rápido de alunos, responsáveis e professores.
- [ ] **Testes End-to-End (E2E) com Playwright** cobrindo jornadas críticas (login → lançamento de nota → visualização pelo aluno → download de PDF).
