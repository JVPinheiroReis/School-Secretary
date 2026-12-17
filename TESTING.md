# Guia de Testes e Qualidade de Código

Este documento descreve como executar a suíte de testes, as verificações estáticas e como estruturar novos testes no **School Secretary**.

---

## 1. Executando os Testes

### Suíte Completa (`controller.sh test`)

Para executar todos os testes (Frontend e Backend) com um banco PostgreSQL temporário e isolado (definido em [`compose.test.yaml`](./compose.test.yaml)):

```bash
./controller.sh test

# Para execução sem pausa de confirmação no final (ex.: CI/CD):
./controller.sh test --no-confirm
```

O script [`scripts/test.sh`](./scripts/test.sh) realiza automaticamente:
1. Limpeza de volumes e container de banco de teste anterior.
2. Inicialização do container PostgreSQL de testes (porta `5433`) aguardando o *healthcheck*.
3. Execução da checagem de tipos, linter e testes unitários do Frontend (`app/`).
4. Sincronização das dependências (`uv sync --locked`) e execução dos testes automatizados do Backend (`api/`) conectados ao PostgreSQL de testes.
5. Remoção automática do container e volumes ao finalizar.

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
```

#### Frontend (`app/`)
Utiliza **TypeScript** (`tsc`), **Biome** (formatação e lint) e **Vitest** + **Testing Library** + **@vitest/coverage-v8** (testes de componentes, hooks, serviços, middleware e route handlers):

```bash
cd app/

# Executa typecheck + biome check --write + vitest run
npm run test

# Executa toda a suíte gerando relatório de cobertura (V8)
npm run test:coverage

# Comandos individuais de qualidade de código:
npm run typecheck     # Verifica tipagem TypeScript (tsc --noEmit)
npm run check         # Analisa formatação e lint com Biome
npm run check:write   # Corrige problemas de formatação e lint automaticamente
```

---

## 2. Estrutura e Criação de Testes

### Backend (`api/`)
Os testes ficam dentro da pasta `tests/` de cada app Django e de `utils/`, divididos por responsabilidade:

- `api/{app}/tests/test_models.py` — Regras de negócio, validações e métodos dos models.
- `api/{app}/tests/test_serializers.py` — Validação de payloads e serialização de dados.
- `api/{app}/tests/test_views.py` — Testes de integração dos endpoints REST, matriz de permissões por papel (RBAC), isolamento de queryset e ações customizadas (`@action`).
- `api/utils/tests/test_utils.py` — Testes parametrizados (`subTest`) de validadores (CPF, CEP, telefone) e utilitários de data.

> **Convenção:** Todo arquivo de teste deve começar com o prefixo `test_` (ex.: `test_views.py`) para ser descoberto automaticamente pelo `manage.py test`.

### Frontend (`app/`)
Os arquivos de teste ficam **colocalizados** junto ao módulo que testam, utilizando o sufixo `.test.ts` ou `.test.tsx`:

- **Componentes**: `app/src/components/UserInfoCard/index.test.tsx`
- **Hooks**: `app/src/hooks/useEvent.test.ts`, `app/src/hooks/useNotification.test.ts`
- **Contextos**: `app/src/contexts/UserContext.test.tsx`
- **Serviços e Interceptors HTTP**: `app/src/services/api.test.ts`, `app/src/services/auth.test.ts`
- **Middleware e Route Handlers Next.js**: `app/src/middleware.test.ts`, `app/src/app/(account)/auth/routes.test.ts`
- **Utilitários e Páginas**: `app/src/utils/download-file.test.ts`, `app/src/app/(account)/dashboard/page.test.tsx`

---

## 3. Logs e Monitoramento de Exceções

O Backend conta com um middleware de captura de exceções ([`api/school/middleware.py`](./api/school/middleware.py)) e configuração de logger em [`api/users/logger.py`](./api/users/logger.py), exibindo os logs diretamente no terminal onde o servidor Django está rodando. Para acompanhar os logs do banco PostgreSQL:

```bash
docker compose logs -f db
```
