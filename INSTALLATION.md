# Guia de Instalação e Execução

Instruções para configurar e executar o **School Secretary** utilizando [**mise**](https://mise.jdx.dev/) para gerenciar as versões das ferramentas locais e **Docker Compose** exclusivamente para o banco de dados **PostgreSQL**.

---

## 1. Pré-requisitos

- [**mise**](https://mise.jdx.dev/) (instala automaticamente Python `3.14`, `uv`, Node.js `24` e Biome nas versões definidas em [`mise.toml`](./mise.toml))
- **Docker** e **Docker Compose** (apenas para o container do PostgreSQL)
- **Bash** (Linux/macOS ou Git Bash/WSL no Windows)

---

## 2. Configuração Inicial

1. **Instale as ferramentas do projeto via `mise`**:

   ```bash
   mise install
   ```

2. **Gere os arquivos de variáveis de ambiente (`.env`)**:

   ```bash
   ./controller.sh genenvs
   ```

   > Copia os arquivos `.env.example` para `.env` dentro de `api/`, `app/` e `db/`. Em ambientes de produção, revise e altere as credenciais geradas.

3. **Inicie o container do banco de dados PostgreSQL**:

   ```bash
   ./controller.sh start
   ```

   > Sobe o serviço `db` (`postgres:18`) na porta `5432` e aguarda o *healthcheck* (`pg_isready`).

---

## 3. Executando Backend e Frontend

### Backend (`api/`)

Em um terminal, execute:

```bash
cd api/
uv sync --locked
uv run python manage.py makemigrations
uv run python manage.py migrate
uv run python manage.py runserver 8000
```

> Ou utilize o atalho `./scripts/dev.sh` dentro de `api/`.

Para criar uma conta de superusuário (administrador):

```bash
./controller.sh createsuperuser
```

### Frontend (`app/`)

Em outro terminal, execute:

```bash
cd app/
npm install
npm run dev
```

> Ou utilize o atalho `./scripts/dev.sh` dentro de `app/`.

### URLs de Acesso

- **Aplicação Web (Frontend)**: [`http://localhost:3000`](http://localhost:3000)
- **API Base (Backend)**: [`http://localhost:8000/`](http://localhost:8000/)
- **Painel Administrativo (Django Admin)**: [`http://localhost:8000/admin/`](http://localhost:8000/admin/)

---

## 4. Comandos do `controller.sh`

O script [`controller.sh`](./controller.sh) centraliza as rotinas da pasta [`scripts/`](./scripts/). Adicione a flag `--no-confirm` ao final de qualquer comando para pular a confirmação de encerramento (útil em pipelines CI/CD).

| Comando | Descrição |
| :--- | :--- |
| `./controller.sh genenvs` | Cria os arquivos `.env` a partir dos `.env.example` de `api/`, `app/` e `db/`. |
| `./controller.sh start` | Sobe o container PostgreSQL em background (`docker compose up -d --build --wait`). |
| `./controller.sh stop` | Para e remove o container do banco de dados (`docker compose down`). |
| `./controller.sh restart` | Executa `stop` seguido de `start`. |
| `./controller.sh createsuperuser` | Cria um usuário administrador interativamente via `uv run python manage.py createsuperuser`. |
| `./controller.sh test` | Sobe um PostgreSQL isolado (`compose.test.yaml`, porta `5433`), executa os testes do frontend e backend localmente e remove o container ao final. |

---

## 5. Variáveis de Ambiente

Cada módulo possui seu próprio `.env.example`:

- **[`api/.env.example`](./api/.env.example)**: Configurações do Django (`DJANGO_SECRET_KEY`, `DEBUG`, `DJANGO_ALLOWED_HOSTS`), conexão com o banco (`DATABASE_HOST=localhost`, `DATABASE_PORT=5432`), CORS/CSRF (`localhost:3000` e `localhost:8000`) e `SCRIPT_NAME=/`. Carregado automaticamente via `python-dotenv`.
- **[`app/.env.example`](./app/.env.example)**: Porta do servidor Node (`PORT=3000`) e URLs da API (`NEXT_PUBLIC_PUBLIC_API_HOST=http://localhost:8000/` e `NEXT_PUBLIC_PRIVATE_API_HOST=http://localhost:8000/`).
- **[`db/.env.example`](./db/.env.example)**: Credenciais e diretório de dados do PostgreSQL (`POSTGRES_DB`, `POSTGRES_USER`, `POSTGRES_PASSWORD`, `PGPORT`).
