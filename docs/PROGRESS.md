# Progress Log

Resume point: read this file first if the session is interrupted.

## Phase 1 — Planning, architecture, design system — DONE (pending final gate)

Built:
- Next.js 14 App Router scaffold (TS strict, Tailwind, ESLint) renamed to `frameflow`
- All stack deps: mongoose, zod, jose, bcryptjs, @google/generative-ai, recharts,
  TanStack Query/Table, RHF, radix primitives, sonner, next-themes, marked, dompurify
- Dev deps: vitest + RTL + jsdom, Playwright + axe, Storybook 8.6.18 (pinned for Next 14),
  tsx, prettier
- Scripts: dev/build/start/lint/typecheck/test/test:coverage/test:e2e/seed/storybook
- Design tokens: dark (navy) + light themes as CSS vars, glass utilities, status colors
- UI kit: button, input, textarea, select, label, card, badge, dialog, sheet, table,
  tabs, dropdown-menu, avatar, progress, separator, switch, skeleton, sonner
- Common: StatusBadge/SeverityBadge/HealthBadge/PriorityBadge, EmptyState, PageHeader,
  Breadcrumbs, ThemeToggle, AppShell (collapsible sidebar, mobile Sheet, topbar search,
  theme toggle, user menu, skip link)
- Pages: landing (hero/features/how-it-works/CTA), /design-system token reference,
  auth + dashboard route stubs, error/not-found/loading, robots, sitemap
- Storybook stories: Button, StatusBadges, Card, Input, EmptyState (a11y addon)
- Docs: ARCHITECTURE.md, DESIGN_SYSTEM.md, AI_DEVELOPMENT.md, PROJECT_BRIEF.txt
- Tests: utils unit test (smoke)

Remains: backend + auth (Phase 2), all feature pages (Phase 3), AI (Phase 4),
test hardening (Phase 5), CI/CD + deploy docs (Phase 6).

## Phase 2 — Backend, auth, protected routes — DONE

Built:
- src/lib/env.ts (Zod-validated env incl. optional GROQ_API_KEY/GROQ_MODEL fallback),
  db.ts (cached Mongoose connection), rate-limit.ts (sliding window), jwt.ts
  (jose HS256, httpOnly+Secure+SameSite=Lax cookie), auth.ts (requireUser/requireRole,
  consistent {error:{code,message}} helpers), password.ts (bcrypt + invite codes),
  activity.ts, serialize.ts, api-client.ts, validators.ts (all Zod schemas)
- Models: Organization, User(role), Client, Project, Task, ReviewItem, Conversation,
  ActivityEvent — all org-scoped with indexes
- API: POST /api/auth/register|login|logout, GET/PATCH/DELETE /api/auth/me,
  GET/POST /api/auth/invite (admin), POST /api/auth/join, GET /api/health
- middleware.ts: UX-only redirect of protected paths to /login?next=…
- Real login + register pages (RHF + Zod, inline errors, password strength meter,
  demo-account button)
- scripts/seed.ts: idempotent demo org + admin/member, 8 clients, 14 projects,
  ~60 tasks, 20 review items (realistic agency content)
- Unit tests: validators, rate limiter, JWT roundtrip/tamper, requireUser/requireRole
  (24 tests passing)

Bugs found & fixed:
- jose rejected TextEncoder Uint8Array under jsdom → node-env pragma for jwt test
- stale tsbuildinfo masked a target error → cleared, added ES2022 target
- seed enum typing → added literal types to templates
- eslint unused-var on destructured confirmPassword / unused request params

Remains: REST APIs for projects/tasks/reviews/clients/analytics (Phase 3),
AI routes (Phase 4), e2e (Phase 5), CI/CD (Phase 6).

## Phase 3 — Core dashboard features — DONE

Built:
- REST APIs: GET /api/clients (+POST), GET/POST /api/projects,
  GET/PATCH/DELETE /api/projects/[id] (DELETE admin-only, cascades tasks+reviews),
  GET/POST /api/tasks, PATCH/DELETE /api/tasks/[id], GET/POST /api/reviews,
  PATCH /api/reviews/[id], GET /api/analytics/summary, GET /api/activity
- Dashboard: KPI cards, Recharts area chart (2W/4W range), health donut,
  tasks-by-status bar chart, deadlines list, recent activity — TanStack Query
- Projects page: grid/table toggle, debounced search, status/health/client
  filters, sort, pagination, URL-synced params, create/edit dialog, delete
  confirm, CSV export
- Project detail: overview stats, members, tabs (Tasks/UI Reviews/Activity),
  inline edit + add task/review actions
- Tasks page: TanStack Table + board view, filters, bulk select + bulk status
  change, optimistic "Move to" with rollback, pagination, URL params
- Reviews page: severity/status filters, create form, resolve/reopen with
  optimistic UI + rollback, toasts
- Settings: profile update, theme toggle, change password, org members +
  admin invite code with copy
- error.tsx per dashboard group, per-page metadata, OG tags
- Tests: csv util, common components (33 total passing)

Bugs found & fixed:
- zod coerce.number + RHF resolver type mismatch → explicit z.number + valueAsNumber
- Mongoose populate types → unknown casts
- Unused imports flagged by lint
- Removed unreachable criticalReviews badge (KPIs list didn't include it)

Remains: AI features (Phase 4), dynamic-import charts + perf (Phase 5),
CI/CD + deploy docs (Phase 6).

## Phase 4 — AI features (done)
- src/lib/ai: provider abstraction (Gemini primary, Groq fallback composite),
  org-scoped snapshot grounding, prompt templates with injection defenses,
  JSON extract/repair + Zod validation
- POST /api/ai/chat: SSE streaming, per-user rate limit, history persisted
  in MongoDB; GET/DELETE /api/ai/conversations[/:id]
- POST /api/ai/report: client status report (JSON, repair+retry once),
  tone selector, .md download on project detail page
- POST /api/ai/ticket: review → structured dev ticket dialog on reviews page
- Assistant UI: streaming tokens w/ aria-live, stop/regenerate/copy,
  sanitized markdown (marked+DOMPurify), suggested prompts, conversation
  sidebar, project-context selector
- docs/AI_INTEGRATION.md; unit tests for JSON pipeline + provider retry
  (52 tests total passing)

Bugs found & fixed:
- Object.fromEntries on plain Record → wrapped in Object.entries (TS)
- Regenerate flow initially corrupted message history → slice to last
  user message instead
- Lint: unused imports, unescaped apostrophe, prefer-const

Remains: Phase 5 testing/perf/security, Phase 6 CI/CD + deploy docs.

## Phase 5 — Testing, performance, security (done)
- 64 unit/component tests (validators, auth, jwt, rate-limit, csv,
  api-authz org-scoping, ai json/provider/components)
- 32 Playwright e2e tests ×2 viewports; in-memory MongoDB + seeded prod
  build via scripts/e2e-server.mjs; axe WCAG scans clean
- Security headers in next.config.mjs; markdown sanitization verified
- recharts dynamically imported (dashboard first-load JS reduced)
- Bugs fixed: register inviteCode, populate MissingSchemaError ×7,
  dev CSP, accent contrast, seed env hoisting, e2e rate-limit flake
- docs/TESTING_REPORT.md; npm audit findings documented (devDeps/Next14)

Remains: Phase 6 CI/CD, Render blueprint, README, demo script, final verify.

## Phase 6 — CI/CD, deployment, documentation (done)
- .github/workflows/ci.yml: lint, typecheck, coverage, build, e2e,
  artifact upload on push/PR
- render.yaml Blueprint (Node web, healthCheckPath /api/health,
  secret env vars sync:false)
- README.md rewritten: overview, features, stack, setup, demo creds,
  API reference, deploy guide, structure, security, limitations
- docs/DEMO_SCRIPT.md: timed walkthrough + 15 viva Q&A
- docs/AI_DEVELOPMENT.md finalized: 8 prompt examples, mistakes log,
  measurable improvements
- Final gate: lint ✓ typecheck ✓ 64 unit tests ✓ 32 e2e ✓ build ✓
  (dashboard first-load JS 265→123 kB after recharts split)

ALL PHASES COMPLETE.

## Post-submission update — AI removed, UI restyled
- AI feature fully removed per request: `/assistant` page, `/api/ai/*`
  routes, `src/lib/ai`, `src/features/assistant`, Conversation model,
  AI env vars (GEMINI/GROQ), `@google/generative-ai` dep, AI docs/tests.
- Marketing copy, sidebar nav, middleware, breadcrumbs, robots updated.
- UI restyled to 60-30-10 rule: neutral ~60% background, tinted surfaces
  ~30%, single violet accent ~10% (globals.css tokens, light + dark).
- New interaction system: `.lift-hover` cards (lift + accent glow),
  accent button glow, sidebar slide + accent bar, `animate-fade-up` page
  transitions, `stagger` card entrances; respects reduced-motion.
