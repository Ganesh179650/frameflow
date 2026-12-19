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
