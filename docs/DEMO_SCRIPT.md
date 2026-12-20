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

## 3:15–5:00 — Design system & UX polish

- Toggle dark/light theme; show the 60-30-10 token system in
  `globals.css` (neutral surfaces dominate, violet accent ~10%).
- Hover any card: lift + accent-tinted shadow + border glow
  (`.lift-hover`); accent buttons get a glow on hover.
- Sidebar: active item shows an accent bar, icons scale, items slide.
- Page transitions: `animate-fade-up` + staggered card entrances.
- Open `/design-system` and Storybook (`npm run storybook`).

## 5:00–6:30 — Testing, CI/CD, deployment

- `npm test` — 64 unit tests; `npm run test:e2e` — 32 Playwright tests
  incl. axe accessibility scans (self-contained in-memory MongoDB).
- `docs/TESTING_REPORT.md` — bugs found & fixed (inviteCode 500,
  populate schema errors, CSP, contrast).
- `.github/workflows/ci.yml` — lint, typecheck, coverage, build, e2e on
  every push/PR with artifacts.
- `render.yaml` — Blueprint deploy; `docs/` for setup steps.

## 6:30–7:30 — Q&A / viva

Use the 12 questions below.

---

## Likely viva questions & answers

1. **How is authorization enforced?**
   Backend-only: every route handler calls `requireUser()`/`requireRole()`,
   verifies the JWT from the httpOnly cookie, and every Mongoose query
   includes `organization: user.org`. Middleware only redirects for UX.
   Proven by `api-authz.test.ts`.

2. **How is the 60-30-10 colour rule applied?**
   ~60% neutral background, ~30% tinted surfaces/borders for cards and
   chrome, ~10% a single violet accent reserved for CTAs, active nav
   states and focus rings — so the accent always means "actionable".

3. **How do the hover/animation effects work?**
   `.lift-hover` on every Card gives translateY + accent-tinted shadow +
   border glow on hover; accent buttons get a glow shadow; sidebar items
   slide and show an accent bar; `animate-fade-up`/`stagger` give page and
   card entrance animations; all respect `prefers-reduced-motion`.

4. **How do you handle loading/empty/error states?**
   Every data view has skeletons, EmptyState CTAs, and error cards with
   retry; TanStack Query drives caching/invalidation; mutations are
   optimistic with rollback (alerts, tasks, reviews).

5. **What's the biggest bug testing caught?**
   Signup 500 — `Organization` required `inviteCode` the register route
   never set. Also `populate()` MissingSchemaError across 7 routes because
   Mongoose needs the target model imported in each route bundle.

6. **How does e2e run without Atlas?**
   `scripts/e2e-server.mjs` boots `mongodb-memory-server` (MongoDB 4.4 for
   non-AVX CPUs + libssl1.1 shim), seeds it, builds, and serves `next start`.

7. **Why in-memory rate limiting?**
   Single-instance Render deployment makes it correct and dependency-free;
   the module documents the Redis swap path for horizontal scaling.

8. **How are secrets handled?**
   `.env.local` gitignored; env validated with Zod at startup;
   `.env.example` documents names; CI/e2e use ephemeral values;
   `git ls-files` verified clean.

9. **Trade-offs of JWT in cookies vs sessions?**
   Stateless, no session store needed; httpOnly+Secure+SameSite=Lax prevents
   XSS theft and CSRF-ish leaks; 7-day expiry; trade-off: no server-side
   revocation without a denylist.

10. **Why shadcn/ui-style hand-written components?**
    Full control over design tokens (glass surfaces, dark theme, 60-30-10
    palette), zero runtime dependency on a component library's CSS, and
    every component is auditable for accessibility.

11. **How is the dashboard performant?**
    recharts (~100 kB) is `next/dynamic` code-split; KPI shell renders
    instantly; charts hydrate after; `next/image` ready; no layout shift
    (fixed skeletons).

12. **What would you add next?**
    Redis-backed rate limiting/sessions, object storage for review
    screenshots, real-time presence, multi-region DB, Lighthouse CI budgets.
