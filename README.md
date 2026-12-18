# School Secretary

Sistema fullstack de gestão escolar e secretaria acadêmica. Centraliza o controle de alunos, matrículas, turmas, notas, frequência, planejamento de aulas, eventos, acervo/empréstimos de recursos e emissão de documentos em PDF.

---

## Principais Funcionalidades

- **Gestão Acadêmica**: Controle de alunos, responsáveis, matrículas, turmas, disciplinas, itinerários formativos e horários de aulas.
- **Diário do Professor**: Lançamento de notas, registro de presença, planejamento semanal de aulas e reserva de salas.
- **Financeiro e Secretaria**: Gestão de contratos, controle de mensalidades, histórico de pagamentos, advertências e suspensões.
- **Relatórios em PDF**: Emissão automatizada de boletins, relatórios de frequência, histórico acadêmico, relatórios financeiros e contratos.
- **Comunicação e Recursos**: Mural de eventos, agenda escolar, sistema de notificações e controle de empréstimo de materiais/equipamentos.

---

## Arquitetura e Tecnologias

A aplicação é executada localmente com **mise** gerenciando as versões de runtimes/ferramentas (Python, `uv`, Node.js, `pnpm` e Biome) e **Docker Compose** exclusivamente para o banco de dados **PostgreSQL**:

| Componente | Diretório | Tecnologias Principais | Responsabilidade |
| :--- | :--- | :--- | :--- |
| **Frontend** | `app/` | Next.js 16, React 19, TypeScript, Tailwind CSS 4 | Interface web (`http://localhost:3000`), sessão via cookies e rotas de autenticação. |
| **Backend** | `api/` | Django 6, DRF, SimpleJWT, xhtml2pdf, `uv` | API RESTful (`http://localhost:8000`), regras de negócio, autenticação JWT, RBAC e geração de PDFs. |
| **Database** | `db/` | PostgreSQL 18 (Docker Compose) | Persistência relacional dos dados do sistema (`localhost:5432`). |

### Estrutura de Diretórios

```text
School-Secretary/
├── api/                # Backend (Django + Django REST Framework)
│   ├── resources/      # App de recursos escolares e empréstimos
│   ├── school/         # App de turmas, matérias, aulas, salas e eventos
│   ├── students/       # App de alunos, notas, presença, contratos e financeiro
│   ├── users/          # App de autenticação e gerenciamento de usuários
│   └── utils/          # Utilitários (geração de PDFs, relatórios, validações)
├── app/                # Frontend (Next.js App Router)
├── db/                 # Configuração e Dockerfile do PostgreSQL
├── docs/               # Documentos de escopo e requisitos do projeto
├── scripts/            # Scripts auxiliares de automação
├── compose.yaml        # Orquestração do container PostgreSQL
├── mise.toml           # Versões de Python, uv, Node.js, pnpm e Biome
└── controller.sh       # CLI para gerenciar o ciclo de vida do banco e testes
```

---

## Como Executar

**Pré-requisitos:** [**mise**](https://mise.jdx.dev/) e **Docker** (com Docker Compose) instalados.

1. **Na primeira vez, execute o setup completo** (instala runtimes via `mise`, gera `.env`, instala dependências, sobe o PostgreSQL e aplica migrações):
   ```bash
   ./controller.sh setup
   ```

2. **Inicie a aplicação** (garante que o banco está rodando sem recriá-lo, aplica migrações pendentes e sobe API + Frontend juntos):
   ```bash
   ./controller.sh start
   ```

3. **Acesso inicial local (usuário `root` padrão):**
   Ao executar `./controller.sh setup`, `./controller.sh start` ou `./controller.sh api` com `DEBUG=True`, um superusuário padrão é criado automaticamente (de forma idempotente) caso ainda não exista:
   - **E-mail:** `root@colegioexemplo.edu.br` (configurável via `DEV_ROOT_EMAIL` em `api/.env`)
   - **Senha:** `root123` (configurável via `DEV_ROOT_PASSWORD` em `api/.env`)

   Caso prefira criar outros superusuários manualmente:
   ```bash
   ./controller.sh createsuperuser
   ```

- **Frontend**: `http://localhost:3000`
- **Backend / API**: `http://localhost:8000`
- **Django Admin**: `http://localhost:8000/admin/`

#### Comandos úteis do `controller.sh`
- `./controller.sh start` (ou `dev`) — Inicia API + Frontend juntos (`Ctrl+C` encerra ambos mantendo o PostgreSQL ligado).
- `./controller.sh stop [--all]` — Encerra instâncias em execução da API e do Frontend (adicione `--all` para parar também o PostgreSQL).
- `./controller.sh restart` — Reinicia API e Frontend.
- `./controller.sh api` / `./controller.sh app` — Inicia apenas o Backend ou apenas o Frontend.
- `./controller.sh db {start|stop|restart|status|logs|reset}` — Controla o container PostgreSQL separadamente.
- `./controller.sh seed` — Popula o banco local (idempotente, apenas com `DEBUG=True`) com turmas, disciplinas, aulas, eventos, recursos e contas de demonstração (`aluno`, `professor`, `responsavel`, `secretaria` com senha `dev123`).
- `./controller.sh test [--coverage] [--e2e]` — Executa todos os testes localmente (SQLite em memória, sem Docker).
- `./controller.sh e2e [args...]` — Executa a suíte End-to-End com **Playwright** subindo API (`:8001`) e App (`:3001`) em SQLite temporário.
- `./controller.sh help` — Lista todos os comandos disponíveis.

> Para mais detalhes de configuração e variáveis de ambiente, consulte o [Guia de Instalação](./INSTALLATION.md).

---

## Autenticação e Controle de Acesso (RBAC)

### Fluxo de Autenticação
1. O usuário realiza login no frontend (`/auth/login`), que solicita um par de tokens JWT (`access` e `refresh`) ao endpoint `POST /users/token/`.
2. Os tokens são armazenados em cookies gerenciados pelas rotas internas do Next.js (`/auth/login`, `/auth/refresh`, `/auth/logout`).
3. O `proxy.ts` do Next.js protege as rotas privadas no cliente, enquanto uma instância centralizada do Axios (`app/src/services/api.ts`) injeta automaticamente o cabeçalho `Authorization: Bearer <token>` e renova tokens expirados.

### Níveis de Permissão
O acesso aos endpoints da API e às telas do sistema é controlado pelo papel (`role`) atribuído ao usuário:

- **`STUDENT` (Aluno)**: Visualiza dados acadêmicos próprios, eventos, agenda e notificações.
- **`GUARDIAN` (Responsável)**: Possui visibilidade equivalente à do aluno vinculado, além de acesso a informações contratuais/financeiras.
- **`PROFESSOR` (Professor)**: Gerencia notas, frequência, planejamentos semanais, agenda e reservas de sala de suas turmas.
- **`STAFF` (Secretaria/Administração)**: Acesso administrativo amplo sobre cadastros escolares, matrículas, contratos, recursos e relatórios (não pode criar, alterar ou excluir contas `SUPERUSER`).
- **`SUPERUSER` (Administrador Geral)**: Acesso irrestrito a todo o sistema.

---

## Documentação Complementar

- [**Guia de Instalação (`INSTALLATION.md`)**](./INSTALLATION.md) — Passo a passo para execução com Docker ou localmente.
- [**Guia de Testes (`TESTING.md`)**](./TESTING.md) — Como rodar e criar testes no backend (`manage.py test`) e frontend (`Vitest` + `Biome`).
- [**Documentação da API (`api/README.md`)**](./api/README.md) — Lista detalhada de todos os endpoints REST, parâmetros e exemplos de requisição.
- [**Documentação do Frontend (`app/README.md`)**](./app/README.md) — Mapa de páginas e rotas internas da aplicação Next.js.

---

## Autores

- **João Victor Pinheiro Reis** — Frontend e Sistema de Autenticação
- **João Miguel Freire de Oliveira Mendes** — Backend e Sistema de Logs
