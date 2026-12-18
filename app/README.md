# Documentação do Frontend (`app/`)

Interface web construída com **Next.js 16 (App Router)**, **React 19**, **TypeScript**, **Tailwind CSS 4**, primitivos **Radix UI / shadcn/ui**, **TanStack Table**, **React Hook Form + Zod**, **Schedule-X**, **Recharts 3** e **cmdk**.

---

## 1. Estrutura Interna (`app/src/`)

```text
app/src/
├── app/                # Rotas e páginas do Next.js (App Router)
│   ├── (account)/      # Rotas autenticadas, login e route handlers de sessão
│   ├── (announcements)/ # Mural de avisos, agenda, eventos, aulas e notificações
│   ├── (marketing)/    # Páginas institucionais (/about)
│   └── healthcheck/    # Endpoint de verificação de saúde do container
├── components/         # Componentes visuais reutilizáveis
│   ├── ui/             # Primitivos shadcn/ui customizados com variantes institucionais
│   └── school/         # Blocos de domínio escolar (DataTable, Calendário, KPIs, Documentos, Ctrl+K)
├── contexts/           # Contextos globais React (ex.: UserContext)
├── hooks/              # Custom hooks para consumo de dados da API
├── lib/                # Identidade institucional (school.ts), formatadores BR e getLocalDateIso (formatters.ts) e utilitários (utils.ts)
├── mocks/              # Modo demo offline opt-in (NEXT_PUBLIC_USE_MOCKS=true) sem Faker
├── services/           # Cliente HTTP Axios (api.ts) e serviços de autenticação
├── testing/            # Factories @faker-js/faker exclusivas para testes unitários (factories.ts)
├── types/              # Definições puras de tipos e enums TypeScript (sem código de runtime)
├── utils/              # Funções utilitárias (ex.: download de arquivos/PDFs)
├── config.ts           # Centralização das URLs da API e rotas de navegação
├── proxy.ts            # Proteção de rotas privadas aceitando cookie access ou refresh (Next.js 16)
```

---

## 2. Páginas da Aplicação

Em execução local (`pnpm run dev`), o frontend responde em `http://localhost:3000/` e se comunica diretamente com o backend em `http://localhost:8000/`.

| Rota | Arquivo Principal | Acesso | Descrição |
| :--- | :--- | :--- | :--- |
| `/` | `app/(account)/page.tsx` | Público | Tela de login com suporte a desafio 2FA (TOTP) e link de recuperação de senha. |
| `/forgot-password` | `app/(account)/forgot-password/page.tsx` | Público | Solicitação de link de recuperação de senha por e-mail. |
| `/reset-password` | `app/(account)/reset-password/page.tsx` | Público | Redefinição de senha mediante `uid` e `token`. |
| `/dashboard` | `app/(account)/dashboard/page.tsx` | Privado | Painel principal adaptado ao papel do usuário (`STUDENT`, `GUARDIAN`, `PROFESSOR`, `STAFF`). |
| `/profile` | `app/(account)/profile/page.tsx` | Privado | Dados cadastrais, alteração de senha, configuração 2FA (`STAFF`/`SUPERUSER`), carteirinha digital (`STUDENT`) e ficha oficial. |
| `/users` | `app/(account)/users/page.tsx` | Privado (`STAFF`/`SUPERUSER`) | Cadastro, edição, ativação de usuários e importação em massa de alunos via CSV. |
| `/diary` | `app/(account)/diary/page.tsx` | Privado (`PROFESSOR`/`STAFF`/`SUPERUSER`) | Diário de classe com lançamento/edição de notas bimestrais e registro de chamada por turma. |
| `/performance` | `app/(account)/performance/page.tsx` | Privado (`PROFESSOR`/`STAFF`/`SUPERUSER`) | Gráficos de desempenho por turma, correlação presença × notas, painel de atenção, monitoramento de faltas (> 25%), eficiência escolar e exportação CSV/Excel. |
| `/academic-record` | `app/(account)/academic-record/page.tsx` | Privado | Histórico acadêmico unificado (boletim, frequência, PDFs, ocorrências, justificativas/atestados, declarações oficiais com QR Code e carteirinha digital). |
| `/week-planning` | `app/(account)/week-planning/page.tsx` | Privado | Consulta e gerenciamento de planejamentos semanais de aula. |
| `/resources` | `app/(account)/resources/page.tsx` | Privado | Recursos escolares, controle completo de empréstimos (retirada/devolução/atrasos) e acervo de livros. |
| `/rooms` | `app/(account)/rooms/page.tsx` | Privado (`PROFESSOR`/`STAFF`/`SUPERUSER`) | Catálogo e reservas de salas e laboratórios com validação de conflitos de horário. |
| `/finance` | `app/(account)/finance/page.tsx` | Privado (`STAFF`/`GUARDIAN`/`STUDENT`) | Gestão de mensalidades, checkout simulado Pix/Boleto, baixa automática, recibo PDF e relatório financeiro PDF. |
| `/enrollments` | `app/(account)/enrollments/page.tsx` | Privado (`STAFF`/`GUARDIAN`/`STUDENT`) | Matrícula/rematrícula online com upload de documentos, aprovação pela secretaria e contratos educacionais em PDF. |
| `/meetings` | `app/(account)/meetings/page.tsx` | Privado (`PROFESSOR`/`STAFF`/`GUARDIAN`) | Disponibilização de horários e agendamento de reuniões de pais. |
| `/tickets` | `app/(account)/tickets/page.tsx` | Privado | Canal protocolado (`SEC-YYYY-NNNN`) de chamados e mensagens com a secretaria. |
| `/audit` | `app/(account)/audit/page.tsx` | Privado (`STAFF`/`SUPERUSER`) | Trilha de auditoria visual paginada e filtrável de alterações em notas, contratos, mensalidades e matrículas. |
| `/agenda` | `app/(announcements)/agenda/page.tsx` | Privado | Agenda escolar com criação/edição, anexos de enunciados e entregas/avaliação de trabalhos. |
| `/events` | `app/(announcements)/events/page.tsx` | Privado | Calendário acadêmico consolidado (eventos, provas, trabalhos e feriados), CRUD de eventos, inscrições e lista de participantes. |
| `/inbox` | `app/(announcements)/inbox/page.tsx` | Privado | Notificações, envio de comunicados com confirmação de leitura e preferências multicanal (E-mail/Web Push/WhatsApp). |
| `/lessons` | `app/(announcements)/lessons/page.tsx` | Privado | Grade de horários e aulas. |
| `/about` | `app/(marketing)/about/page.tsx` | Público | Página institucional com informações sobre o sistema. |
| `/verify/[hash]` | `app/(marketing)/verify/[hash]/page.tsx` | Público | Validação pública de autenticidade de declarações oficiais e carteirinha digital por QR Code. |
| `/manifest.webmanifest` | `app/manifest.ts` | Público | Manifesto PWA (acompanhado de `public/sw.js`, com cache exclusivo de assets estáticos — nunca HTML autenticado, `/api/` ou `/auth/`). |

---

## 3. Route Handlers Internos (Next.js API)

O frontend possui rotas internas de servidor para intermediar a autenticação com o Django e gerenciar cookies de sessão com segurança:

| Rota | Método | Descrição |
| :--- | :--- | :--- |
| `/auth/login` | `POST` | Envia credenciais para a API Django (`/users/token/`) e salva os tokens JWT nos cookies. |
| `/auth/refresh` | `POST` | Atualiza o token de acesso expirado utilizando o `refresh` token armazenado em cookie. |
| `/auth/logout` | `POST` | Limpa os cookies de autenticação e encerra a sessão do usuário. |
| `/healthcheck` | `GET` | Retorna `200 OK` para verificação de disponibilidade da aplicação. |

---

## 4. Comunicação com a API e Convenções

1. **Configuração Centralizada de Rotas ([`src/config.ts`](./src/config.ts))**:
   - `ROUTES`: URLs públicas da API configuradas via `NEXT_PUBLIC_PUBLIC_API_HOST` (padrão local: `http://localhost:8000/`).
   - `ROUTES_INTERNAL`: URLs usadas nas chamadas Server-Side/Route Handlers via `NEXT_PUBLIC_PRIVATE_API_HOST` (padrão local: `http://localhost:8000/`).
   - `NAVIGATION`: Constantes com os caminhos das páginas do frontend e atalhos para o Django Admin.

2. **Cliente HTTP Autenticado ([`src/services/api.ts`](./src/services/api.ts))**:
   - Sempre importe a instância configurada (`import api from "@/services/api"`) em vez do `axios` puro.
   - Os interceptors anexados injetam automaticamente o token JWT (`Authorization: Bearer ...`) e tentam renovar a sessão caso recebam `401 Unauthorized`. Erros `403 Forbidden` são rejeitados sem redirecionamento global, permitindo mensagens inline sem loop.
   - Em downloads/abertura inline de PDF ([`src/utils/download-file.ts`](./src/utils/download-file.ts)), a revogação da Blob URL ocorre após 60s para evitar abas em branco.

3. **Custom Hooks ([`src/hooks/`](./src/hooks/))**:
   - A busca e mutação de dados nas páginas e componentes são encapsuladas em hooks dedicados (`useFetchData` com suporte a `enabled`, refs estáveis e cancelamento via `AbortController`, além de `useStudents` com `?compact=true`, `useGrades`, `usePresences`, `useWarnings` e `useSuspensions` com filtros server-side).
   - O dashboard centraliza as chamadas de `agenda`, `events`, `notifications` e `resources` (pulando `resources` para `GUARDIAN`) evitando requisições duplicadas.
   - Datas padrão de formulários usam `getLocalDateIso()` (`src/lib/formatters.ts`) para evitar deslocamento UTC após as 21h no Brasil (`UTC-3`).

4. **Mocks, Modo Offline e Factories de Teste**:
   - **Padrão (`NEXT_PUBLIC_USE_MOCKS=false`)**: os hooks consomem diretamente a API Django e refletem estados vazios e erros reais. Para desenvolvimento local com dados realistas, prefira popular o banco com `./controller.sh seed`.
   - **Modo demo offline (`NEXT_PUBLIC_USE_MOCKS=true` em `app/.env`)**: quando ativado explicitamente, os hooks retornam dados determinísticos em português de [`src/mocks/schoolData.ts`](./src/mocks/schoolData.ts) (sem `@faker-js/faker`), permitindo trabalhar no frontend mesmo sem o backend em execução.
   - **Tipos puros vs. Factories**: arquivos em [`src/types/`](./src/types/) contêm apenas interfaces e enums puros (sem imports de `@faker-js/faker`). Factories aleatórias para testes unitários ficam isoladas em [`src/testing/factories.ts`](./src/testing/factories.ts).

---

## 5. Scripts Disponíveis (`package.json`)

Execute a partir do diretório `app/`:

| Comando | Descrição |
| :--- | :--- |
| `pnpm run dev` | Inicia o servidor de desenvolvimento do Next.js na porta `3000`. |
| `pnpm run build` | Compila a aplicação para produção. |
| `pnpm run start` | Inicia o servidor Next.js em modo de produção (após `build`). |
| `pnpm run test` | Executa checagem de tipos (`tsc`), correção automática de formatação/lint (`biome check --write`) e testes unitários (`vitest`). |
| `pnpm run test:coverage` | Executa toda a suíte de validação com relatório de cobertura de código (`@vitest/coverage-v8`). |
| `pnpm run test:e2e` | Executa a suíte E2E com **Playwright** (`app/e2e/`). Para subir API e App automaticamente com SQLite temporário, use `./controller.sh e2e` na raiz. |
| `pnpm run typecheck` | Valida a tipagem TypeScript sem emitir arquivos (`tsc --noEmit`). |
| `pnpm run check` | Verifica formatação e regras de lint em `src/` com **Biome**. |
| `pnpm run check:write` | Corrige automaticamente formatação e lint em `src/` com **Biome**. |
