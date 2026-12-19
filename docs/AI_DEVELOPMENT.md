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
