# Guia de Instalação e Execução

Instruções para configurar e executar o **School Secretary** utilizando [**mise**](https://mise.jdx.dev/) para gerenciar as versões das ferramentas locais e **Docker Compose** exclusivamente para o banco de dados **PostgreSQL**.

---

## 1. Pré-requisitos

- [**mise**](https://mise.jdx.dev/) (instala automaticamente Python `3.14`, `uv`, Node.js `24`, `pnpm` e Biome nas versões definidas em [`mise.toml`](./mise.toml))
- **Docker** e **Docker Compose** (apenas para o container do PostgreSQL)
- **Bash** (Linux/macOS ou Git Bash/WSL no Windows)

---

## 2. Configuração Inicial (Primeira Vez)

Execute o comando de setup automatizado na raiz do projeto:

```bash
./controller.sh setup
```

Ele executa automaticamente:
1. Instalação dos runtimes (`python`, `uv`, `node`, `pnpm`, `biome`) via `mise install`.
2. Geração dos arquivos `.env` faltantes em `api/`, `app/` e `db/` a partir dos `.env.example` (sem sobrescrever arquivos já customizados).
3. Instalação das dependências do Backend (`uv sync --locked`) e do Frontend (`pnpm install --frozen-lockfile`).
4. Inicialização do container PostgreSQL (somente se ainda não estiver rodando), aplicação das migrações do Django e criação automática do superusuário padrão `root` (`root@colegioexemplo.edu.br` / `root123`, apenas quando `DEBUG=True`).

Para popular o banco local com dados escolares realistas (turmas, disciplinas, aulas, eventos, recursos e contas demo `secretaria`, `professor`, `aluno` e `responsavel` com senha `dev123`):

```bash
./controller.sh seed
```

Caso queira criar outros superusuários manualmente:

```bash
./controller.sh createsuperuser
```

---

## 3. Executando a Aplicação

### Tudo em um comando (Recomendado)

```bash
./controller.sh start
```

> Também aceita o alias `./controller.sh dev`. O script verifica se o PostgreSQL já está rodando (evitando recriar/subir o banco toda vez), aplica migrações pendentes e inicia o **Backend (`:8000`)** e o **Frontend (`:3000`)** juntos no mesmo terminal. Ao pressionar `Ctrl+C`, apenas a API e o Frontend são encerrados — o banco continua ligado para a próxima execução.

### Executando separadamente (Opcional)

Caso prefira rodar cada serviço em um terminal próprio:

```bash
./controller.sh api   # Sobe apenas o Backend (:8000)
./controller.sh app   # Sobe apenas o Frontend (:3000)
```

### URLs de Acesso

- **Aplicação Web (Frontend)**: [`http://localhost:3000`](http://localhost:3000)
- **API Base (Backend)**: [`http://localhost:8000/`](http://localhost:8000/)
- **Painel Administrativo (Django Admin)**: [`http://localhost:8000/admin/`](http://localhost:8000/admin/)

---

## 4. Comandos do `controller.sh`

O script [`controller.sh`](./controller.sh) centraliza as rotinas da pasta [`scripts/`](./scripts/). Execute `./controller.sh help` para ver a ajuda no terminal.

| Comando | Descrição |
| :--- | :--- |
| `./controller.sh setup` | Preparação inicial completa (`mise`, `.env`, dependências, banco e migrações). |
| `./controller.sh start` (ou `dev`) | Garante o banco de pé (sem reiniciar se já estiver ativo), migra e inicia API + Frontend. |
| `./controller.sh stop [--all]` | Encerra os servidores da API (`:8000`) e Frontend (`:3000`); use `--all` para parar também o PostgreSQL. |
| `./controller.sh restart` | Encerra e inicia novamente API e Frontend. |
| `./controller.sh api` | Garante o banco de pé, migra e inicia apenas o Backend (`:8000`). |
| `./controller.sh app` | Inicia apenas o Frontend (`:3000`). |
| `./controller.sh db start` | Inicia o PostgreSQL se não estiver em execução. |
| `./controller.sh db stop` | Para e remove o container do PostgreSQL. |
| `./controller.sh db restart` | Reinicia o container do PostgreSQL. |
| `./controller.sh db status` | Mostra o status do container PostgreSQL. |
| `./controller.sh db logs` | Acompanha os logs do PostgreSQL em tempo real. |
| `./controller.sh db reset` | Recria o banco do zero removendo o volume de dados (`docker compose down -v`). |
| `./controller.sh seed` | Popula o banco local com dados escolares realistas e contas demo (`DEBUG=True`). |
| `./controller.sh createsuperuser` | Cria um superusuário Django interativamente (garantindo o banco de pé antes). |
| `./controller.sh genenvs [--force]` | Gera arquivos `.env` faltantes (use `--force` para sobrescrever existentes). |
| `./controller.sh test [--coverage] [--e2e]` | Executa os testes de frontend e backend localmente (SQLite em memória, sem Docker); `--e2e` inclui Playwright. |
| `./controller.sh e2e [args...]` | Executa a suíte E2E Playwright subindo API (`:8001`) e App (`:3001`) com SQLite temporário e `.next-e2e`. |

---

## 5. Variáveis de Ambiente

Cada módulo possui seu próprio `.env.example`:

- **[`api/.env.example`](./api/.env.example)**: Configurações do Django (`DJANGO_SECRET_KEY`, `DEBUG`, `DJANGO_ALLOWED_HOSTS`, `TIME_ZONE=America/Sao_Paulo`, `USE_TZ=True`), conexão com o banco (`DATABASE_HOST=localhost`, `DATABASE_PORT=5432`), CORS/CSRF (`localhost:3000` e `localhost:8000`), `SCRIPT_NAME=/` e credenciais do superusuário local (`DEV_ROOT_EMAIL`, `DEV_ROOT_NAME`, `DEV_ROOT_PASSWORD`). Carregado automaticamente via `python-dotenv`.
- **[`app/.env.example`](./app/.env.example)**: Porta do servidor Node (`PORT=3000`), URLs da API (`NEXT_PUBLIC_PUBLIC_API_HOST=http://localhost:8000/` e `NEXT_PUBLIC_PRIVATE_API_HOST=http://localhost:8000/`) e modo offline opt-in (`NEXT_PUBLIC_USE_MOCKS=false`).
- **[`db/.env.example`](./db/.env.example)**: Credenciais e porta do PostgreSQL 18 (`POSTGRES_DB`, `POSTGRES_USER`, `POSTGRES_PASSWORD`, `PGPORT`). O volume `db_data` monta em `/var/lib/postgresql` (padrão da imagem `postgres:18`).

> **Migrações versionadas:** os arquivos em `api/*/migrations/` são versionados no Git (não estão no `.gitignore`). Ao alterar models, gere e revise as migrações localmente com `uv run python manage.py makemigrations` antes de commitar.
