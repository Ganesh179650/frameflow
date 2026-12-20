# Frameflow

**AI-powered project & UI-review SaaS for web/UI agencies.**

Frameflow gives agencies one place to manage client projects, delivery tasks
and UI review feedback — plus an AI assistant that answers questions grounded
in your organisation's real delivery data, drafts client status reports, and
turns messy review comments into structured dev tickets.

![CI](https://github.com/YOUR_USERNAME/frameflow/actions/workflows/ci.yml/badge.svg)

## Features

- **Projects & clients** — CRUD, health/status tracking, progress, deadlines, CSV export
- **Tasks** — table + kanban board, priorities, assignees, due dates, bulk actions
- **UI Reviews** — severity-tracked design/QA feedback with resolve workflow
- **Dashboard** — KPIs, recharts visualisations, upcoming deadlines, activity feed
- **AI Assistant** — SSE-streamed chat grounded in an org-scoped data snapshot
- **AI Client Report** — one-click client-ready status report (JSON-validated, repair/retry) with Markdown export
- **Review → Ticket** — AI converts review feedback into a structured dev ticket with repro steps and acceptance criteria
- **Team** — organisations, admin/member roles, invite codes
- **Design system** — dark glass HUD theme + light theme, Storybook, `/design-system` page

## Tech stack

Next.js 14 (App Router) · React 18 · TypeScript strict · Tailwind CSS ·
shadcn/ui · Zod · React Hook Form · TanStack Query/Table · Recharts ·
MongoDB Atlas + Mongoose · JWT (jose) httpOnly cookies · bcryptjs ·
Gemini API (`@google/generative-ai`) with Groq fallback · SSE streaming ·
Vitest + RTL · Playwright + axe-core · GitHub Actions · Render

## Architecture

```
Browser ──► Next.js App Router
              ├── (marketing)/(auth)/(dashboard) pages  ──► TanStack Query ──► /api/*
              ├── Route handlers: requireUser() → Zod → org-scoped Mongoose queries
              ├── /api/ai/* → provider (Gemini → Groq fallback) → SSE / JSON
              └── MongoDB Atlas ◄──► Gemini / Groq APIs (server-side only)
```

Full details: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) ·
[docs/DESIGN_SYSTEM.md](docs/DESIGN_SYSTEM.md) ·
[docs/AI_INTEGRATION.md](docs/AI_INTEGRATION.md) ·
[docs/AI_DEVELOPMENT.md](docs/AI_DEVELOPMENT.md)

## Getting started

### Prerequisites

- Node.js 20+
- MongoDB Atlas cluster (or any MongoDB URI)
- An AI key: `GROQ_API_KEY` (console.groq.com) and/or `GEMINI_API_KEY`
  (aistudio.google.com) — Groq is preferred when both are set

### Setup

```bash
npm install
cp .env.example .env.local   # fill in values
npm run seed                 # demo org + data (idempotent)
npm run dev                  # http://localhost:3000
```

### Demo credentials (after `npm run seed`)

| Role    | Email                  | Password    |
|---------|------------------------|-------------|
| Admin   | demo@frameflow.app     | Demo1234!   |
| Member  | dev@frameflow.app      | Demo1234!   |

### Scripts

| Command | Purpose |
|---|---|
| `npm run dev` / `build` / `start` | Next.js |
| `npm run lint` / `typecheck` | ESLint / `tsc --noEmit` |
| `npm test` / `test:coverage` | Vitest unit + component |
| `npm run test:e2e` | Playwright (self-contained: in-memory Mongo + seeded build) |
| `npm run seed` | Seed demo data |
| `npm run storybook` | Component workshop |

## API reference

All endpoints return `{ data }` or `{ error: { code, message } }` and require
the `ff_session` JWT cookie except auth/health endpoints. Every query is
scoped to the caller's organisation.

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/auth/register` `/login` `/logout` | Auth (rate-limited) |
| GET | `/api/auth/me` | Current user |
| GET/POST | `/api/clients` | Client list / create |
| GET/POST | `/api/projects` · GET/PATCH/DELETE `/api/projects/[id]` | Projects (delete = admin) |
| GET/POST | `/api/tasks` · GET/PATCH/DELETE `/api/tasks/[id]` | Tasks |
| GET/POST | `/api/reviews` · GET/PATCH `/api/reviews/[id]` | UI reviews |
| GET | `/api/analytics/summary` | Dashboard KPIs + chart data |
| GET | `/api/activity` | Org activity feed |
| POST | `/api/ai/chat` | SSE-streamed assistant chat |
| POST | `/api/ai/report` | Client status report (JSON) |
| POST | `/api/ai/ticket` | Review → dev ticket (JSON) |
| GET/DELETE | `/api/ai/conversations[/:id]` | Chat history |
| GET | `/api/health` | DB connectivity check |

## Testing

- **Unit/component**: 64 Vitest tests — validators, JWT, rate limiter,
  auth helpers, API authorization (org scoping), AI JSON repair, provider
  retry, markdown sanitization, chat components.
- **E2E**: 32 Playwright tests across Chromium + mobile viewport —
  register→login→dashboard, protected redirects, project CRUD, search,
  review resolve, mocked AI streaming, logout, axe accessibility scans.
  Runs fully self-contained via `scripts/e2e-server.mjs`.
- See [docs/TESTING_REPORT.md](docs/TESTING_REPORT.md) for coverage, bugs
  found, and known limitations.

## Deployment (Render)

1. Create a MongoDB Atlas cluster; under **Network Access** add `0.0.0.0/0`
   (or Render's outbound IPs) so the service can connect.
2. Push this repo to GitHub.
3. In Render: **New → Blueprint** → select the repo. `render.yaml` provisions
   a Node web service (`npm ci && npm run build`, `npm start`,
   `healthCheckPath: /api/health`).
4. Fill in secret env vars when prompted: `MONGODB_URI`, `GEMINI_API_KEY`,
   `GROQ_API_KEY`, `NEXT_PUBLIC_APP_URL`.
5. After first deploy, set `NEXT_PUBLIC_APP_URL` to your service URL and
   redeploy.
6. Seed demo data (optional): `MONGODB_URI=... npm run seed`.

## Security notes

- JWT in `httpOnly` + `Secure` + `SameSite=Lax` cookies; middleware redirect
  is UX-only — every route handler calls `requireUser()`/`requireRole()`.
- All inputs Zod-validated; consistent `{error:{code,message}}` responses.
- Org-scoped queries everywhere; authorization covered by unit tests.
- Rate limits on auth + AI routes; AI prompts treat all stored/user content
  as data (injection defence); outputs length-capped.
- Security headers incl. CSP; markdown sanitised with DOMPurify.
- No secrets in the repo — see `.env.example`.

## Screenshots

<!-- Add screenshots of: landing, dashboard, projects, assistant chat,
     AI report, reviews, settings (light + dark) -->

## Project structure

```
src/
  app/(marketing|auth|dashboard)   pages & layouts
  app/api/*                        REST + AI route handlers
  components/ui|common             shadcn-style UI + app shell
  features/{auth,projects,tasks,reviews,assistant,analytics,settings}
  lib/                             db, auth, jwt, env, validators,
                                   rate-limit, ai/{provider,prompts,snapshot,json,schemas}
  models/                          Mongoose schemas
tests/unit|e2e                     Vitest + Playwright
docs/                              architecture, design system, AI, testing, progress
scripts/                           seed, e2e-server
```

## Limitations & future work

- In-memory rate limiter (single instance); swap for Redis at scale.
- No real-time collaboration/presence; activity feed is poll-based.
- AI report/ticket output is advisory — no auto-created tasks yet.
- File uploads for review screenshots are URL-only (no object storage).
- Lighthouse scores not captured in CI yet.
