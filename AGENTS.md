---
description: Diretrizes permanentes de arquitetura, qualidade, testes e documentação do projeto School Secretary.
---

# AGENTS.md — School Secretary

Este documento define as regras obrigatórias para qualquer agente atuando neste repositório. Toda tarefa que altere código, configuração, scripts ou dependências **só está concluída** quando código, testes, verificações estáticas e documentação estiverem sincronizados.

---

## 1. Arquitetura e Ferramentas do Projeto

O repositório é um monorepo com execução local gerenciada por **`mise`** ([`mise.toml`](./mise.toml)) e **Docker Compose exclusivamente para o banco PostgreSQL** ([`compose.yaml`](./compose.yaml)):

- **`api/` (Backend):** Django 6, Django REST Framework, SimpleJWT, `xhtml2pdf`, Python 3.14 e **`uv`**.
- **`app/` (Frontend):** Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4, `shadcn/ui` (Radix UI), TanStack Table, React Hook Form + Zod, Schedule-X, Recharts 3, `cmdk`, Biome e **`pnpm`**.
- **`db/` (Banco de Dados):** PostgreSQL 18 via Docker Compose (`localhost:5432`).
- **`scripts/` e `controller.sh`:** CLI unificada para `setup`, `start`, `stop`, `restart`, `api`, `app`, `db`, `seed`, `createsuperuser`, `genenvs` e `test`.

### Regras de Ambiente
- Sempre carregue o ambiente do `mise` antes de rodar comandos Python/Node (`eval "$(mise env -s bash)"` ou `PATH="$HOME/.local/bin:$HOME/.local/share/mise/shims:$PATH"`).
- **Frontend:** use exclusivamente **`pnpm`** (`pnpm install`, `pnpm run ...`, `pnpm exec ...`). **Nunca** use `npm`/`npx` nem crie `package-lock.json`.
- **Backend:** use exclusivamente **`uv`** (`uv sync --locked`, `uv run ...`). **Nunca** use `pip` diretamente.
- **Docker:** mantenha o Docker restrito ao PostgreSQL; não adicione serviços de API ou Frontend ao `compose.yaml`.

---

## 2. Convenções de Idioma

- **Backend (`api/`), scripts CLI/automação (`controller.sh`, `scripts/*.sh`, `api/scripts/*.sh`, `app/scripts/*.sh`) e infraestrutura/Docker (`db/Dockerfile`, `compose.yaml`, workflows/configs):** todo código, **todas as mensagens do lado do servidor/desenvolvedor** — incluindo nomes de campos, `verbose_name`, respostas de API, mensagens de erro/validação, logs, saídas de comandos `manage.py`, ajuda/saídas da CLI e comentários em scripts/Dockerfiles — devem estar em **inglês** (`LANGUAGE_CODE=en-us`).
- **Frontend (`app/`), templates de relatórios PDF voltados ao usuário final e documentação (`*.md`):** interface, labels, validações de formulário, mensagens ao usuário final e documentação devem estar em **português do Brasil (`pt-BR`)**.

---

## 3. Padrões Obrigatórios por Camada

### Backend (`api/`)
- **RBAC e Isolamento:** toda view/endpoint deve declarar explicitamente permissões por papel (`STUDENT`, `GUARDIAN`, `PROFESSOR`, `STAFF`, `SUPERUSER`) e isolar o queryset conforme o usuário autenticado.
- **Validadores Nativos:** validações de CPF, CEP e telefone residem em `api/utils/validators.py` sem dependências externas.
- **Comandos Locais (`manage.py`):** comandos voltados a desenvolvimento (`ensure_dev_root`, `seed_dev_data`) devem ser **idempotentes** e bloqueados quando `settings.DEBUG` for `False` (permitindo override apenas com `--force`).
- **Migrações:** ao alterar qualquer `models.py`, gere e revise as migrações (`makemigrations`) antes de finalizar.

### Frontend (`app/`)
- **Estética Escolar Institucional:**
  - Preserve a paleta **Clássico Acadêmico** em OKLCH ([`app/src/app/globals.css`](./app/src/app/globals.css)), a tipografia (`IBM Plex Sans`, `Source Serif 4`, `IBM Plex Mono`), os tokens semânticos (`status-approved`, `status-recovery`, `status-failed`, `status-info`) e `tabular-nums` para notas, datas e valores numéricos.
  - Em **tabelas**, renderize os valores das células diretamente sobre o fundo da tabela (sem badges ou quadrados/caixas de fundo nas células); use apenas tipografia e cor semântica quando necessário.
  - Não reintroduza classes CSS legadas em `globals.css` nem crie `tailwind.config.ts` (Tailwind CSS v4 usa configuração CSS-first com `@theme inline`).
- **Separação Estrita entre Tipos, Mocks e Factories de Teste:**
  - `app/src/types/*.ts` deve conter **apenas interfaces, tipos e enums puros**. **Nunca** importe `@faker-js/faker` em `types/` ou em qualquer arquivo de runtime/produção.
  - Factories aleatórias com `@faker-js/faker` ficam exclusivamente em `app/src/testing/factories.ts` (com suporte a `overrides?: Partial<T>`), importadas apenas por arquivos `*.test.ts(x)`.
  - Mocks de interface no frontend são **opt-in explícitos** via `NEXT_PUBLIC_USE_MOCKS=true` (`app/src/mocks/config.ts` e `app/src/mocks/schoolData.ts`). No modo padrão (`false`/ausente), hooks e contextos devem refletir fielmente a API real, expondo listas vazias e erros verdadeiros.
- **Comunicação com a API e Rotas:**
  - Centralize URLs da API e rotas de navegação em `app/src/config.ts` (`ROUTES`, `ROUTES_INTERNAL`, `NAVIGATION`).
  - Use sempre o cliente autenticado `api` (`@/services/api`) em vez de `axios` puro.
  - Proteção de rotas usa `app/src/proxy.ts` (convenção Next.js 16); não recrie `middleware.ts`.
  - Use `<Image />` do `next/image` em vez de `<img>` para manter zero avisos no Biome.

---

## 4. Checklist Obrigatório de Testes e Validação

Antes de considerar qualquer alteração pronta ou criar um commit:

1. **Criar ou Reconfigurar Testes:**
   - Nova funcionalidade ou correção de bug → **adicione testes** cobrindo o cenário feliz, casos de borda/erro e permissões (RBAC no backend; renderização/interação/estados de erro no frontend).
   - Mudança intencional de comportamento, contrato ou interface → **atualize os testes afetados** para refletirem o novo comportamento com precisão (nunca desabilite nem enfraqueça asserções para "fazer passar").
   - No frontend, importe factories exclusivamente de `@/testing/factories`.
   - No backend, nomeie arquivos de teste com prefixo `test_` (ex.: `test_views.py`, `test_commands.py`).

2. **Executar a Suíte Completa:**
   ```bash
   ./controller.sh test
   ```
   Confirme que:
   - `tsc --noEmit` termina com **0 erros**.
   - `biome check` termina com **0 erros e 0 warnings**.
   - Todas as suítes do **Vitest** (frontend) e do **Django** (backend em SQLite `:memory:`) passam 100%.

3. **Build de Produção (quando aplicável):**
   Sempre que modificar dependências (`package.json`/`pnpm-lock.yaml`), rotas/páginas, `layout.tsx`, `globals.css`, `proxy.ts`, `next.config.*` ou imports compartilhados, execute:
   ```bash
   cd app && pnpm run build
   ```

4. **Sintaxe de Shell Scripts (quando aplicável):**
   Sempre que editar `controller.sh` ou qualquer arquivo `*.sh`, execute:
   ```bash
   bash -n controller.sh scripts/*.sh api/scripts/*.sh app/scripts/*.sh
   ```

---

## 5. Checklist Obrigatório de Documentação

Sempre verifique a tabela abaixo após finalizar o código e **atualize todos os documentos impactados** antes de encerrar a tarefa:

| Tipo de alteração realizada | Documentação que DEVE ser revisada e atualizada |
| :--- | :--- |
| Comandos do `controller.sh`, scripts em `scripts/` ou fluxo de execução local (`setup`, `start`, `seed`, `db`, etc.) | `controller.sh` (`print_help`), `README.md`, `INSTALLATION.md`, `.github/CONTRIBUTING.md` |
| Variáveis de ambiente (`api/.env.example`, `app/.env.example`, `db/.env.example`) | `INSTALLATION.md` e, se relevante ao uso diário, `README.md` / `app/README.md` |
| Endpoints REST, permissões RBAC, ações customizadas (`@action`) ou comandos `manage.py` | `api/README.md` (e sincronize rotas em `app/src/config.ts`) |
| Páginas, rotas Next.js, bibliotecas de UI, estrutura de `app/src/` ou comportamento de mocks | `app/README.md` |
| Estrutura de testes, factories (`app/src/testing/`), mocks em testes ou comandos de cobertura | `TESTING.md` |
| Versões/ferramentas em `mise.toml`, gerenciador de pacotes (`uv`/`pnpm`) ou checks de CI | `.github/workflows/ci.yaml`, `README.md`, `INSTALLATION.md`, `TESTING.md`, `.github/CONTRIBUTING.md` |
| Implementação ou inclusão de funcionalidades planejadas | `TODO.md` |

---

## 6. Higiene de Git e Entrega

- Trabalhe em branches com prefixos semânticos (`feat/`, `fix/`, `refactor/`, `docs/`, `chore/`) e commits pequenos, claros e coerentes.
- **Nunca** commite arquivos `.env` reais, segredos, caches ou alterações colaterais geradas automaticamente (ex.: `app/next-env.d.ts` modificado apenas ao alternar entre `next dev` e `next build`).
- Verifique `git status` antes de encerrar e reporte de forma objetiva o que foi alterado, quais validações rodaram e quais documentos foram atualizados.
