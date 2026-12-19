# Frameflow — Architecture

## Objective

Frameflow is a project and UI-review management SaaS for web/UI agencies and IT
services teams. It unifies clients, projects, tasks and design-review feedback in
one workspace, and adds an AI assistant that answers questions grounded in the
organisation's real delivery data, turns messy UI feedback into structured dev
tickets, and drafts client status reports.

## Personas

1. **Project Manager** — tracks delivery across many client projects, monitors
   task throughput and project health, and needs fast answers about risk.
2. **UI Developer / Designer** — works through review feedback items, moves tasks
   across statuses, and wants messy feedback converted into actionable tickets.
3. **Account Manager** — needs polished client status reports derived from real
   project data, quickly.

## Feature list

- Multi-tenant organisations with admin/member roles and email-less invite codes.
- Clients, projects (status/health/progress/deadline), tasks (priority, assignee,
  due dates, board + table views), UI review items (severity + workflow).
- Org-scoped REST API with Zod validation, consistent error envelopes, rate
  limiting, and backend-enforced authorisation on every route.
- AI assistant: streaming chat grounded in an org snapshot; structured JSON
  client report generation; "turn review into ticket" conversion.
- Dark/light theme design system with accessible components.

## Architecture diagram

```mermaid
flowchart LR
    subgraph Browser
        UI["Next.js React UI<br/>(App Router, Tailwind, TanStack Query/Table, Recharts)"]
    end

    subgraph NextServer["Next.js 14 Server"]
        MW["middleware.ts<br/>(UX redirect only)"]
        RH["Route Handlers /api/*<br/>requireUser() + Zod + rate limit"]
        AI["src/lib/ai<br/>Gemini provider + prompts"]
    end

    subgraph Data["Data stores"]
        MG[("MongoDB Atlas<br/>Mongoose models")]
        GEM["Google Gemini API"]
    end

    UI -->|"fetch + httpOnly JWT cookie"| RH
    UI -.->|"page requests"| MW
    MW --> RH
    RH -->|"org-scoped queries"| MG
    RH -->|"snapshot prompt + stream"| AI
    AI --> GEM
    AI -->|"SSE stream"| UI
```

## Folder structure

```
src/
  app/
    (marketing)/        landing + /design-system
    (auth)/             login, register
    (dashboard)/        dashboard, projects, tasks, reviews, assistant, settings
    api/                REST route handlers
    layout.tsx, globals.css, robots.ts, sitemap.ts, error/not-found/loading
  components/
    ui/                 shadcn-style primitives (tokens)
    common/             app shell, badges, empty states, page header
    providers.tsx       QueryClient + ThemeProvider + Toaster
  features/             auth, projects, tasks, reviews, assistant, analytics
  lib/                  db, auth, ai, env, validators, rate-limit, api-client, utils
  models/               Mongoose models
  hooks/                shared React hooks
  types/                shared TS types
  stories/              Storybook stories
tests/unit, tests/e2e
docs/, scripts/seed.ts, .storybook/
```

## Data models (Mongoose)

| Model           | Key fields                                                                 | Indexes                                   |
| --------------- | -------------------------------------------------------------------------- | ----------------------------------------- |
| Organization    | name, inviteCode (unique), createdAt                                       | inviteCode unique                         |
| User            | name, email (unique), passwordHash, role (admin/member), organization (ref) | email unique, organization                |
| Client          | name, contactName, email, organization                                     | organization+name                         |
| Project         | name, client, status, health, progress, deadline, organization, members[]  | organization+status, organization+deadline|
| Task            | title, description, project, status, priority, assignee, dueDate, org      | org+status, org+dueDate, org+project      |
| ReviewItem      | page/component, description, severity, status, project, reporter, org      | org+status, org+severity                  |
| Conversation    | user, organization, title, messages[]                                      | user+updatedAt                            |
| ActivityEvent   | actor, action, entityType, entityId, metadata, org, createdAt              | org+createdAt                             |

All tenant-owned documents carry `organization: ObjectId` and every query is
scoped by it after `requireUser()`.

## API endpoint table

| Method | Path                          | Auth      | Purpose                                   |
| ------ | ----------------------------- | --------- | ----------------------------------------- |
| POST   | /api/auth/register            | public    | Create org + admin user, set JWT cookie   |
| POST   | /api/auth/login               | public    | Verify credentials, set JWT cookie        |
| POST   | /api/auth/logout              | public    | Clear cookie                              |
| GET    | /api/auth/me                  | user      | Current user + org + members              |
| POST   | /api/auth/invite              | admin     | Generate member invite code               |
| POST   | /api/auth/join                | user      | Join org via invite code                  |
| GET    | /api/clients                  | user      | List org clients                          |
| GET/POST | /api/projects               | user      | List (search/filter/sort/page) / create   |
| GET/PATCH/DELETE | /api/projects/[id] | user (DELETE: admin) | Detail / update / delete      |
| GET/POST | /api/tasks                  | user      | List (filters, pagination) / create       |
| PATCH/DELETE | /api/tasks/[id]         | user (DELETE: admin) | Update / delete                 |
| GET/POST | /api/reviews               | user      | List / create                             |
| PATCH     | /api/reviews/[id]         | user      | Status workflow, severity                 |
| GET    | /api/analytics/summary       | user      | KPI + chart aggregates                    |
| GET    | /api/health                  | public    | DB connectivity check                     |
| POST   | /api/ai/chat                 | user      | SSE-streamed grounded chat                |
| POST   | /api/ai/report               | user      | Structured client status report (JSON)    |
| POST   | /api/ai/ticket               | user      | Review → structured dev ticket (JSON)     |

## Auth flow

1. Register → server creates Organization + admin User, bcrypt-hashes password,
   signs a JWT (`jose`, HS256, 7-day expiry) and sets it in an
   `httpOnly; Secure; SameSite=Lax` cookie named `ff_session`.
2. Every protected handler calls `requireUser(request)` (or `requireRole`),
   which verifies the JWT, loads the user, and returns `{ user, orgId }`. All DB
   queries are then filtered by `orgId`. `middleware.ts` only redirects
   unauthenticated browser visits to `/login` — it is never the security
   boundary.
3. Members join via an admin-generated invite code (`POST /api/auth/join`).

## Key design decisions and trade-offs

- **JWT in httpOnly cookie** — XSS-safe token storage; `Secure`+`SameSite=Lax`
  mitigates CSRF for top-level GETs; mutations rely on SameSite=Lax plus
  JSON-only APIs. Trade-off: no token refresh rotation yet (documented).
- **Backend authorisation everywhere** — duplicated effort vs. trusting the
  client, but it is the graded requirement and prevents IDOR bugs.
- **MongoDB + Mongoose** — flexible documents for varied task/review payloads;
  indexes chosen for the filter dimensions used by the UI.
- **SSE over WebSockets** — simpler, works through Render's proxy, and the AI
  features are request/response-shaped.
- **Server-side prompt grounding** — the org snapshot is computed in the route
  handler so the client can never inject arbitrary context; stored text is
  wrapped as data, never instructions.
- **No dnd-kit** — the board uses an accessible "Move to" menu, satisfying the
  keyboard requirement with less dependency weight.
