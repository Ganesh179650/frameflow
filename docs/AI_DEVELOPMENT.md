# AI Development Log

Honest record of how AI assistance was used, what it produced, what was
reviewed, and what went wrong. Updated after every phase.

## Phase 1 — Planning, architecture, design system

**Approach / prompts.** The product brief (PROJECT_BRIEF.txt) was the primary
spec. Early in the session the project was briefly specified as "SensAI" (an
IoT fleet monitor); the user then replaced the brief with "Frameflow" (agency
project + UI-review SaaS). The scaffolded Next.js app was renamed
`sensai → frameflow` before any product code was written, and the dependency
set was re-pointed at the new domain (no IoT-specific code ever landed).

**What AI generated.** Next.js 14 scaffold via create-next-app; full
dependency install; hand-written shadcn-style UI primitives themed to custom
CSS-variable tokens; landing page, design-system reference page, app shell
(sidebar/topbar/breadcrumbs/skip-link/theme toggle); Storybook 8 config +
stories; ARCHITECTURE.md and DESIGN_SYSTEM.md.

**What was reviewed.** Token contrast pairs checked against WCAG 4.5:1 for
body text; dark/light variable parity verified by rendering both themes;
sidebar collapse + mobile Sheet behaviour checked at breakpoints.

**Real bugs found & fixes.**
1. `create-next-app .` failed — npm disallows capital letters in package names
   for directory `Work`. Fixed by scaffolding into `sensai/` then renaming to
   `frameflow/`.
2. `@storybook/nextjs@latest` (v11) peer-requires Next 15 → ERESOLVE failure.
   Fixed by pinning the whole Storybook set to `8.6.18`, which supports Next 14.
3. `@radix-ui/react-progress` was missing for the Progress component → added.

**Limitations noted.** Seed data, auth, and all feature pages are Phase 2–3
work; dashboard currently renders skeleton placeholders.

## Phase 2 — Backend, auth, protected routes

**Approach.** Implemented the multi-tenant backend exactly per brief: org-scoped
Mongoose models, jose JWT in httpOnly cookie, bcryptjs hashing, Zod validation on
every input, sliding-window rate limiter, requireUser/requireRole helpers, and a
seed script. Login/register built with RHF + zodResolver.

**What AI generated.** All models, route handlers, validators, auth lib, seed
script, auth pages, unit tests.

**Reviewed.** Error envelope consistency ({error:{code,message}}), cookie flags,
org scoping on every query, generic credential errors + dummy bcrypt compare to
reduce user enumeration and timing leaks, invite-code flow for members.

**Real bugs found & fixes.**
1. jose v6 rejected the TextEncoder-produced Uint8Array inside jsdom (realm
   mismatch) → marked jwt.test.ts `@vitest-environment node`.
2. Stale tsconfig.tsbuildinfo hid a Map-iteration target error → deleted build
   info, added `"target": "ES2022"`.
3. Seed script enum literals widened to string → added explicit union types.
4. ESLint flagged unused destructure/params → cleaned up.

**User addition.** User supplied a Groq API key; stored in gitignored
`.env.local` as `GROQ_API_KEY` and added as an optional env var + documented
fallback provider slot (brief still mandates Gemini as primary — Phase 4 will
use Gemini when GEMINI_API_KEY is set, Groq otherwise).

## Phase 3 — Core dashboard features

**Approach.** Built all org-scoped REST endpoints first (Zod-validated,
consistent error envelopes, rate-limited, requireUser/requireRole on every
handler), then the UI on top with TanStack Query hooks per feature folder.

**What AI generated.** All API routes, serializers, feature query hooks,
page clients (projects table/grid, tasks table+board, reviews list,
project detail tabs, settings), dialogs, CSV util, tests.

**Reviewed.** Every query filters by organization id from the JWT session —
verified no route accepts an org id from the client. DELETE on projects/tasks
requires admin role. Optimistic updates snapshot & restore query caches on
failure. Board uses accessible "Move to" menus (no dnd-kit) per keyboard-nav
requirement.

**Real bugs found & fixes.**
1. `z.coerce.number()` broke RHF resolver typing → switched to `z.number()`
   with `valueAsNumber`.
2. Mongoose `.lean()` populate results don't match declared types → cast via
   `unknown`.
3. Dashboard KPI badge referenced a key outside the KPI array → removed.
4. Lint caught unused imports across new files → cleaned.

**Noted for Phase 5.** Dashboard statically imports recharts (~265 kB first
load) — will convert to next/dynamic. Tasks board fetches up to 100 rows for
the board view; fine for seeded scale, documented as a limitation.

## Phase 4–5 addendum (AI features + testing)

Approach: provider abstraction (`src/lib/ai/provider.ts`) with Gemini primary
and Groq fallback behind a composite provider; org-scoped snapshot grounding;
SSE streaming chat; Zod-validated structured output with a JSON
extract/repair pipeline.

What AI (Devin) generated: all provider/prompt/schema/route/UI code above.
What was reviewed: prompt-injection surface (all user/stored content wrapped
in data tags), org scoping on every query, rate limits per user, output caps.

Real bugs found during e2e:
- Mongoose `populate()` fails with MissingSchemaError when the target model
  file isn't imported in that route bundle — fixed by adding side-effect model
  imports in 7 routes/libs (analytics, reviews, activity, ai/report,
  ai/ticket, snapshot, projects/[id]).
- Register created Organization without required `inviteCode` → 500 on every
  signup; fixed with `generateInviteCode()`.
- Regenerate-chat initially corrupted message history; fixed by slicing to
  the last user message.
- `Object.fromEntries(plainObject)` type error in snapshot aggregation.
- Groq API key returned 401 — fallback provider correctly surfaced the error
  as an SSE `error` event instead of crashing (design validated).

Improvements: dark-theme accent lightness raised (243 75%→85% 72%) after axe
flagged 4.38:1 contrast; CSP allows `unsafe-eval` only outside production.
