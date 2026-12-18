# Guia de Testes e Qualidade de Código

Este documento descreve como executar a suíte de testes, as verificações estáticas e como estruturar novos testes no **School Secretary**.

---

## 1. Executando os Testes

### Suíte Completa (`controller.sh test`)

Para executar todos os testes (Frontend e Backend) de uma vez, sem precisar do Docker em execução:

```bash
./controller.sh test

# Com relatório de cobertura (V8 no frontend + Coverage.py no backend):
./controller.sh test --coverage
```

O script [`scripts/test.sh`](./scripts/test.sh) realiza automaticamente:
1. Carregamento do ambiente gerenciado pelo `mise` (`node`, `pnpm`, `python`, `uv`, `biome`).
2. Execução da checagem de tipos, linter e testes unitários do Frontend (`app/`).
3. Sincronização das dependências (`uv sync --locked`) e execução dos testes automatizados do Backend (`api/`) com **SQLite em memória** ([`test_settings.py`](./api/School-Secretary/test_settings.py)).

---

### Localmente (Manual)

Certifique-se de ter configurado o ambiente conforme o [Guia de Instalação](./INSTALLATION.md).

#### Backend (`api/`)
Utiliza o framework nativo de testes do Django (`unittest` / `APITestCase`), configuração otimizada de testes ([`School-Secretary/test_settings.py`](./api/School-Secretary/test_settings.py) com `MD5PasswordHasher`) e **Coverage.py**:

```bash
cd api/

# Executar toda a suíte de testes (rápida)
uv run python manage.py test --settings=School-Secretary.test_settings

# Executar com relatório de cobertura de código
uv run coverage run manage.py test --settings=School-Secretary.test_settings
uv run coverage report

# Executar testes de um app ou módulo específico (users, school, students, resources ou utils)
uv run python manage.py test school --settings=School-Secretary.test_settings

# Validar que todas as migrações estão geradas e commitadas (mesmo check do CI)
uv run python manage.py makemigrations --check --dry-run --settings=School-Secretary.test_settings
```

#### Frontend (`app/`)
Utiliza **TypeScript** (`tsc`), **Biome** (formatação e lint) e **Vitest** + **Testing Library** + **@vitest/coverage-v8** (testes de componentes, hooks, serviços, middleware e route handlers):

```bash
cd app/

# Executa typecheck + biome check --write + vitest run
pnpm run test

# Executa toda a suíte gerando relatório de cobertura (V8)
pnpm run test:coverage

# Comandos individuais de qualidade de código:
pnpm run typecheck     # Verifica tipagem TypeScript (tsc --noEmit)
pnpm run check         # Analisa formatação e lint com Biome
pnpm run check:write   # Corrige problemas de formatação e lint automaticamente

# Testes End-to-End (E2E) com Playwright (com app e API rodando localmente):
pnpm exec playwright install chromium   # Apenas na primeira vez
pnpm run test:e2e
```

A suíte E2E em [`app/e2e/academic-journey.spec.ts`](./app/e2e/academic-journey.spec.ts) valida o manifesto PWA (`/manifest.webmanifest`) e a jornada completa `login → lançamento de nota no /diary → visualização pelo aluno no /academic-record → download de PDF autenticado → carteirinha estudantil digital com QR Code`.

---

## 2. Estrutura e Criação de Testes

### Backend (`api/`)
Os testes ficam dentro da pasta `tests/` de cada app Django e de `utils/`, divididos por responsabilidade:

- `api/{app}/tests/test_models.py` — Regras de negócio, validações e métodos dos models.
- `api/{app}/tests/test_serializers.py` — Validação de payloads e serialização de dados.
- `api/{app}/tests/test_views.py` — Testes de integração dos endpoints REST, matriz de permissões por papel (RBAC), isolamento de queryset e ações customizadas (`@action`).
- `api/utils/tests/test_utils.py` — Testes parametrizados (`subTest`) de validadores (CPF, CEP, telefone), utilitários de data, QR Code SVG (Versões 1–9 até 230 bytes) e cabeçalho sanitizado de `pdfgen`.
- `api/users/tests/test_audit_hardening.py` — Regressão de segurança/RBAC, buscas por e-mail (`user__email`), escopo estrito docente, empréstimo/exclusão de recursos, justificativas aprovadas, `?compact=true` e filtros server-side.
- `api/users/test_commands.py` e `api/school/tests/test_seed_command.py` — Testes de idempotência e proteção de ambiente (`DEBUG=False`) dos comandos `ensure_dev_root` e `seed_dev_data`.

> **Convenção:** Todo arquivo de teste deve começar com o prefixo `test_` (ex.: `test_views.py`) para ser descoberto automaticamente pelo `manage.py test`.

### Frontend (`app/`)
Os arquivos de teste ficam **colocalizados** junto ao módulo que testam, utilizando o sufixo `.test.ts` ou `.test.tsx`:

- **Componentes**: `app/src/components/UserInfoCard/index.test.tsx`
- **Hooks**: `app/src/hooks/useEvent.test.ts`, `app/src/hooks/useNotification.test.ts`
- **Contextos**: `app/src/contexts/UserContext.test.tsx`
- **Serviços e Interceptors HTTP**: `app/src/services/api.test.ts`, `app/src/services/auth.test.ts`
- **Proxy e Route Handlers Next.js**: `app/src/proxy.test.ts`, `app/src/app/(account)/auth/routes.test.ts`
- **Utilitários e Páginas**: `app/src/utils/download-file.test.ts`, `app/src/app/(account)/dashboard/page.test.tsx`

> **Factories e Mocks em Testes:** Use [`app/src/testing/factories.ts`](./app/src/testing/factories.ts) (`createFakeUser`, `createFakeEvent`, etc., com suporte a `overrides`) para gerar dados em testes unitários. Não importe `@faker-js/faker` dentro de `app/src/types/` ou código de produção. Os testes de hooks validam tanto o modo padrão (API real, expondo erros e listas vazias) quanto o modo demo explícito (`NEXT_PUBLIC_USE_MOCKS=true`, servido por [`app/src/mocks/schoolData.ts`](./app/src/mocks/schoolData.ts)).

---

## 3. Logs e Monitoramento de Exceções

O Backend conta com um middleware de captura de exceções ([`api/school/middleware.py`](./api/school/middleware.py)) e configuração de logger em [`api/users/logger.py`](./api/users/logger.py), exibindo os logs diretamente no terminal onde o servidor Django está rodando. Para acompanhar os logs do banco PostgreSQL:

```bash
docker compose logs -f db
```
