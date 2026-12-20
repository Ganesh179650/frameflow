# Frameflow — Demo Script (6–8 minutes)

## 0:00–0:45 — Architecture & design system

> "Frameflow is a production-grade Next.js 14 SaaS for web/UI agencies.
> Everything is TypeScript strict, feature-foldered, and documented."

- Show repo tree: `src/app` routes, `src/features`, `src/lib`, `src/models`, `tests/`.
- Open `docs/ARCHITECTURE.md` (Mermaid diagram) and `docs/DESIGN_SYSTEM.md`.
- Open `/design-system` page — every token and component variant live.
- Toggle dark/light via the topbar theme switch.

## 0:45–1:45 — Auth & authorization

- `/register` a fresh workspace (or log in as `demo@frameflow.app`).
- Point out: Zod + React Hook Form, password-strength meter, generic
  credential errors, JWT in httpOnly cookie.
- Open `src/lib/auth.ts` — `requireUser()`/`requireRole()`; every API
  handler calls it and scopes queries by `organization`.
- Open `tests/unit/api-authz.test.ts` — proves org A cannot read/modify
  org B's data (real JWT, mocked DB).
- Settings page: profile, theme, change password, invite code.

## 1:45–3:15 — Dashboard & core features

- Dashboard: KPI cards, recharts (note `next/dynamic` code-split),
  health donut, deadlines, activity.
- Projects: grid/table, search + filters (URL-synced), CSV export,
  create/edit dialog, detail page with Tasks/Reviews/Activity tabs.
- Tasks: table + board views, bulk select, optimistic updates with rollback.
- Reviews: severity badges, resolve/reopen, optimistic UI + toasts.

## 3:15–5:00 — Live AI features

- **Assistant** (`/assistant`): ask *"What is at risk this week?"* —
  response streams via SSE, grounded in the org snapshot
  (`src/lib/ai/snapshot.ts`). Show conversation history sidebar,
  stop/regenerate/copy, project-context selector.
- **AI Report**: on a project page → *Generate report* → client-ready
  JSON report rendered as cards → download `.md`.
- **AI Ticket**: on a review item → *AI ticket* → structured dev ticket
  with repro steps, expected/actual, acceptance criteria, a11y notes.
- Open `docs/AI_INTEGRATION.md` — grounding, injection defence, limits.

## 5:00–6:30 — Testing, CI/CD, deployment

- `npm test` — 64 unit tests; `npm run test:e2e` — 32 Playwright tests
  incl. axe accessibility scans (self-contained in-memory MongoDB).
- `docs/TESTING_REPORT.md` — bugs found & fixed (inviteCode 500,
  populate schema errors, CSP, contrast).
- `.github/workflows/ci.yml` — lint, typecheck, coverage, build, e2e on
  every push/PR with artifacts.
- `render.yaml` — Blueprint deploy; `docs/` for setup steps.

## 6:30–7:30 — Q&A / viva

Use the 15 questions below.

---

## Likely viva questions & answers

1. **How is authorization enforced?**
   Backend-only: every route handler calls `requireUser()`/`requireRole()`,
   verifies the JWT from the httpOnly cookie, and every Mongoose query
   includes `organization: user.org`. Middleware only redirects for UX.
   Proven by `api-authz.test.ts`.

2. **How do you prevent prompt injection in the AI chat?**
   All stored/user content travels inside `<org_data>`/`<user_message>`
   JSON data blocks; the system prompt declares them data, never
   instructions; the system prompt is never echoed; outputs are
   length-capped; per-user rate limits apply.

3. **Why SSE instead of WebSockets for chat?**
   SSE is one-directional (server→client), works over plain HTTP through
   Render's proxy, auto-reconnects in browsers, and needs no extra
   infrastructure. AbortController gives us stop-generation for free.

4. **What happens when the AI returns malformed JSON?**
   `parseModelJson` extracts the first balanced JSON object (string-aware),
   repairs trailing commas/fences, validates with Zod; on failure the route
   sends the Zod issues back in a repair prompt and retries once before
   returning a friendly 502.

5. **Why two AI providers?**
   Resilience: `FallbackProvider` tries Groq then Gemini (or vice versa)
   on any error — bad key, quota, 5xx. For streaming it fails over only
   before the first chunk so responses never mix providers mid-answer.

6. **How are secrets handled?**
   `.env.local` gitignored; env validated with Zod at startup; AI keys only
   referenced server-side; `.env.example` documents names; CI/e2e use
   ephemeral values; `git ls-files` verified clean.

7. **Why in-memory rate limiting?**
   Single-instance Render deployment makes it correct and dependency-free;
   the module documents the Redis swap path for horizontal scaling.

8. **How do you handle loading/empty/error states?**
   Every data view has skeletons, EmptyState CTAs, and error cards with
   retry; TanStack Query drives caching/invalidation; mutations are
   optimistic with rollback (alerts, tasks, reviews).

9. **What's the biggest bug testing caught?**
   Signup 500 — `Organization` required `inviteCode` the register route
   never set. Also `populate()` MissingSchemaError across 7 routes because
   Mongoose needs the target model imported in each route bundle.

10. **How does e2e run without Atlas/keys?**
    `scripts/e2e-server.mjs` boots `mongodb-memory-server` (MongoDB 4.4 for
    non-AVX CPUs + libssl1.1 shim), seeds it, builds, and serves `next start`.
    AI calls are mocked via Playwright route interception.

11. **Trade-offs of JWT in cookies vs sessions?**
    Stateless, no session store needed; httpOnly+Secure+SameSite=Lax prevents
    XSS theft and CSRF-ish leaks; 7-day expiry; trade-off: no server-side
    revocation without a denylist.

12. **Why shadcn/ui-style hand-written components?**
    Full control over design tokens (glass surfaces, dark HUD theme), zero
    runtime dependency on a component library's CSS, and every component is
    auditable for accessibility.

13. **How is the dashboard performant?**
    recharts (~100 kB) is `next/dynamic` code-split; KPI shell renders
    instantly; charts hydrate after; `next/image` ready; no layout shift
    (fixed skeletons).

14. **What would you improve next?**
    Redis rate limiting + sessions, object storage for screenshots,
    real-time presence, auto-task creation from AI tickets, multi-region
    DB, Lighthouse CI budgets.

15. **How do you know the AI answers are grounded?**
    The system prompt embeds a live org snapshot (project/task/review
    aggregates computed server-side per request); the model is instructed
    to cite project names and admit when data is missing; answers only
    reference the caller's organisation.
