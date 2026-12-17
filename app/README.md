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
├── lib/                # Identidade institucional (school.ts), formatadores BR (formatters.ts) e utilitários (utils.ts)
├── mocks/              # Modo demo offline opt-in (NEXT_PUBLIC_USE_MOCKS=true) sem Faker
├── services/           # Cliente HTTP Axios (api.ts) e serviços de autenticação
├── testing/            # Factories @faker-js/faker exclusivas para testes unitários (factories.ts)
├── types/              # Definições puras de tipos e enums TypeScript (sem código de runtime)
├── utils/              # Funções utilitárias (ex.: download de arquivos/PDFs)
├── config.ts           # Centralização das URLs da API e rotas de navegação
└── proxy.ts            # Proteção de rotas privadas e redirecionamento de sessão (Next.js 16)
```

---

## 2. Páginas da Aplicação

Em execução local (`pnpm run dev`), o frontend responde em `http://localhost:3000/` e se comunica diretamente com o backend em `http://localhost:8000/`.

| Rota | Arquivo Principal | Acesso | Descrição |
| :--- | :--- | :--- | :--- |
| `/` | `app/(account)/page.tsx` | Público | Tela de login do sistema. Redireciona usuários autenticados para `/dashboard`. |
| `/dashboard` | `app/(account)/dashboard/page.tsx` | Privado | Painel principal adaptado ao papel do usuário (`STUDENT`, `GUARDIAN`, `PROFESSOR`, `STAFF`). |
| `/profile` | `app/(account)/profile/page.tsx` | Privado | Visualização dos dados cadastrais e perfil do usuário logado. |
| `/diary` | `app/(account)/diary/page.tsx` | Privado (`PROFESSOR`/`STAFF`/`SUPERUSER`) | Diário de classe com lançamento/edição de notas bimestrais e registro de chamada por turma. |
| `/performance` | `app/(account)/performance/page.tsx` | Privado (`PROFESSOR`/`STAFF`/`SUPERUSER`) | Gráficos de desempenho por turma, correlação presença × notas, painel de atenção pedagógica e monitoramento de faltas (> 25%). |
| `/academic-record` | `app/(account)/academic-record/page.tsx` | Privado | Histórico acadêmico unificado (boletim, frequência, PDFs oficiais) e gestão de advertências/suspensões para `STAFF`/`SUPERUSER`. |
| `/week-planning` | `app/(account)/week-planning/page.tsx` | Privado | Consulta e gerenciamento de planejamentos semanais de aula. |
| `/resources` | `app/(account)/resources/page.tsx` | Privado | Listagem de recursos escolares e controle de empréstimos. |
| `/agenda` | `app/(announcements)/agenda/page.tsx` | Privado | Agenda escolar com tarefas e compromissos das turmas. |
| `/events` | `app/(announcements)/events/page.tsx` | Privado | Mural de eventos escolares e inscrições. |
| `/inbox` | `app/(announcements)/inbox/page.tsx` | Privado | Caixa de entrada de notificações do usuário. |
| `/lessons` | `app/(announcements)/lessons/page.tsx` | Privado | Grade de horários e aulas. |
| `/about` | `app/(marketing)/about/page.tsx` | Público | Página institucional com informações sobre o sistema. |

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
   - Os interceptors anexados injetam automaticamente o token JWT (`Authorization: Bearer ...`) e tentam renovar a sessão caso recebam `401 Unauthorized`.

3. **Custom Hooks ([`src/hooks/`](./src/hooks/))**:
   - A busca e mutação de dados nas páginas e componentes são encapsuladas em hooks dedicados (`useStudent`, `useStudents`, `useSubjects`, `useGrades`, `usePresences`, `useAbsenceReport`, `useWarnings`, `useSuspensions`, `useGroupPerformanceReport`, `useStudentsNeedingAttention`, `useStudentAcademicReport`, `useEvent`, `useAgenda`, `useGroup`, `useProfessor`, `useResource`, `useNotification`, `useWeeklyLessonPlan`, etc.).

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
| `pnpm run typecheck` | Valida a tipagem TypeScript sem emitir arquivos (`tsc --noEmit`). |
| `pnpm run check` | Verifica formatação e regras de lint em `src/` com **Biome**. |
| `pnpm run check:write` | Corrige automaticamente formatação e lint em `src/` com **Biome**. |
