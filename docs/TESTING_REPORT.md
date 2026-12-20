# Testing Report — Frameflow

## Test inventory

| Suite | Tool | Count | Status |
|---|---|---|---|
| Unit + component | Vitest + RTL (jsdom) | 64 tests / 11 files | ✅ all pass |
| E2E | Playwright (chromium + mobile Pixel 7) | 32 tests / 5 specs | ✅ all pass |
| Accessibility | @axe-core/playwright (WCAG 2.0/2.1 A+AA) | 3 pages × 2 viewports | ✅ 0 serious/critical violations |

Run commands: `npm test`, `npm run test:coverage`, `npm run test:e2e`.
E2E boots an in-memory MongoDB 4.4 (`mongodb-memory-server`, seeded via
`scripts/e2e-server.mjs`), builds the app, and serves it with `next start` —
no external services needed. Each test gets a unique `X-Forwarded-For` IP via
a Playwright fixture so per-IP rate limits don't interfere.

## Coverage (v8, unit tests only)

Overall: **11.3% lines** — intentionally concentrated on pure logic:

| Area | Coverage | Notes |
|---|---|---|
| `src/lib` (auth, jwt, rate-limit, validators, csv, ai/json) | ~55–97% per file | core logic well covered |
| `src/lib/ai/provider.ts` | ~40% | SDK mocked; retry/timeout/fallback paths tested |
| API route handlers | partial (`projects/[id]` 62%) | authz tests cover the org-scoping contract |
| React components/pages | low in unit | covered by 32 e2e tests instead |

## Bugs found by testing and fixed

| # | Symptom | Root cause | Fix | Regression test |
|---|---|---|---|---|
| 1 | Every signup returned 500 | `Organization.create` missed required `inviteCode` | generate code in register route | e2e register test |
| 2 | Dashboard/projects/reviews 500s | `populate()` needs target model registered in the route bundle; several routes didn't import `Client`/`User`/`Project` | side-effect model imports added to 7 files | e2e dashboard + detail tests |
| 3 | CSP blocked all JS in dev → forms did native GET submits | strict `script-src` lacks `unsafe-eval` required by Next dev HMR | `unsafe-eval` allowed only when `NODE_ENV !== "production"` | full e2e suite |
| 4 | axe: accent text 4.38:1 on dark bg (< 4.5) | dark `--accent` too dark | lightness 66% → 72% | a11y specs |
| 5 | E2E login flakiness | per-IP rate limit (10/min) shared across suite | unique `x-forwarded-for` per test | whole suite stable |
| 6 | `Object.fromEntries(Record)` TS error in AI snapshot | wrong overload | wrapped in `Object.entries` | typecheck |
| 7 | AI regenerate corrupted chat history | wrong slice/filter | slice to last user message | manual + e2e |
| 8 | Seed script crashed outside Next | ESM import hoisting ran `env.ts` before `.env.local` load | `scripts/load-env.ts` imported first | `npm run seed` |
| 9 | `mongodb-memory-server` SIGILL / libcrypto missing | CPU lacks AVX (mongo ≥5) and OS lacks OpenSSL 1.1 | pin mongo 4.4.29 + fetch libssl1.1 in e2e-server | e2e suite |

## Security verification

- Headers (next.config.mjs): CSP, X-Frame-Options DENY, nosniff,
  Referrer-Policy, Permissions-Policy on all routes.
- Markdown output sanitised via marked → DOMPurify allowlist (unit-tested:
  `<script>`/`onerror` stripped).
- No secrets in git: `.env.local` gitignored; `git ls-files` clean;
  `.env.example` contains placeholders only.
- `npm audit`: 29 findings — **all in devDependencies** (Storybook 8 chain,
  eslint-config-next) or require Next 16 (breaking; stack pinned to Next 14).
  No runtime-dependency vulnerabilities in shipped code paths.
- Authorization: unit tests prove org-scoped queries (`organization` filter
  asserted on find/update/delete), 401 unauthenticated, 403 non-admin delete.

## Known limitations

- Rate limiter is in-memory — per-instance only (documented; swap for Redis
  if scaling horizontally).
- CSP uses `unsafe-inline` for scripts (Next.js requirement); `unsafe-eval`
  only in development.
- Coverage % is low for UI/route files by design — e2e covers those paths;
  unit coverage targets logic where mocks are cheap.
- Lighthouse not run locally; run `npx lighthouse http://localhost:3000`
  against a seeded `npm run dev` for scores.
