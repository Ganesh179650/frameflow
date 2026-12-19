# Frameflow Design System

This document is the design-system reference (the project's Figma alternative).
All values are implemented as CSS variables in `src/app/globals.css` and mapped
in `tailwind.config.ts`. View the live reference at `/design-system` and the
component stories via `npm run storybook`.

## Principles

- Modern, clean, professional SaaS aesthetic — dark navy surfaces by default,
  one vivid accent, subtle glass/blur on cards.
- Light and dark themes via `.dark` class (next-themes), defaulting to dark.
- Restrained motion: 150–250 ms transitions, `prefers-reduced-motion` honoured
  globally in CSS.
- WCAG-oriented: visible `:focus-visible` rings, ≥4.5:1 text contrast, semantic
  HTML, labelled controls.

## Color tokens (HSL triplets as CSS vars)

| Token              | Dark value        | Light value       | Usage                        |
| ------------------ | ----------------- | ----------------- | ---------------------------- |
| `background`       | 224 45% 7%        | 220 30% 98%       | App background               |
| `foreground`       | 220 20% 94%       | 222 47% 11%       | Primary text                 |
| `surface`          | 224 40% 10%       | 0 0% 100%         | Cards, panels                |
| `surface-raised`   | 224 38% 13%       | 220 25% 96%       | Elevated panels              |
| `surface-glass`    | navy @ 62% alpha  | white @ 72% alpha | `.glass` utility             |
| `border`           | 224 30% 20%       | 220 20% 88%       | Default borders              |
| `border-strong`    | 224 28% 28%       | 220 18% 78%       | Emphasis borders             |
| `muted`            | 224 32% 16%       | 220 20% 94%       | Muted fills                  |
| `muted-foreground` | 220 14% 62%       | 220 12% 42%       | Secondary text               |
| `accent`           | 243 75% 66%       | 217 91% 50%       | Vivid accent (indigo/blue)   |
| `accent-foreground`| 224 60% 8%        | 0 0% 100%         | Text on accent               |
| `accent-soft`      | 243 60% 20%       | 217 91% 94%       | Accent tint backgrounds      |
| `primary`          | 224 60% 8%        | 222 47% 16%       | Primary buttons              |
| `success`          | 152 55% 50%       | 152 60% 35%       | Done / on-track              |
| `warning`          | 38 92% 58%        | 32 92% 42%        | In review / at-risk          |
| `danger`           | 0 80% 62%         | 0 72% 48%         | Critical / destructive       |
| `info`             | 205 90% 62%       | 205 90% 45%       | Informational                |
| `ring`             | = accent          | = accent          | Focus rings                  |

`*-soft` variants exist for each status colour as badge/tint backgrounds.

## Status color semantics

- **Project status**: planning → info, in-progress → accent, in-review →
  warning, on-hold → muted, done → success.
- **Task status**: todo → muted, in-progress → accent, review → warning,
  done → success.
- **Severity**: low → info, medium → warning, high/critical → danger.
- **Health**: on-track → success, at-risk → warning, off-track → danger.

## Typography

- **Inter** (`font-sans`) — UI text; weights 400/500/600/700.
- **JetBrains Mono** (`font-mono`) — code, IDs, KPI numerals, API examples.
- Scale: `text-xs` helpers → `text-sm` body/UI → `text-base` content →
  `text-lg/xl` card titles → `text-2xl/3xl` page titles → `text-4xl+` hero.
- Loaded via `next/font/google` with `display: swap`.

## Spacing, radii, elevation

- Spacing: Tailwind 4-pt scale; page padding `p-4 sm:p-6 lg:p-8`.
- Radius: `--radius: 0.625rem`; `rounded-md/lg` derive from it.
- Elevation: `shadow-card` (subtle, cards) and `shadow-pop` (popovers,
  dialogs, sheets). Glass cards add `backdrop-blur`.
- Utilities: `.glass`, `.glass-card`, `.text-gradient-accent`,
  `.grid-pattern`, `.scrollbar-thin`.

## Motion tokens

- `fade-in` 250 ms ease-out (page/dialog entrances), `pulse-soft` 1.6 s
  (skeleton-adjacent pulses).
- Component transitions: `duration-150` hovers, `duration-200` overlays.
- `prefers-reduced-motion: reduce` collapses all animation/transition
  durations globally.

## Components (shadcn-style, token-driven)

Button (7 variants × 4 sizes), Input, Textarea, Select, Label, Card (+header/
content/footer), Badge (+semantic variants), Dialog, Sheet, Table, Tabs,
DropdownMenu, Avatar/UserAvatar, Progress, Separator, Switch, Skeleton,
Sonner Toaster, plus app-level `StatusBadge`, `SeverityBadge`, `HealthBadge`,
`PriorityBadge`, `EmptyState`, `PageHeader`, `Breadcrumbs`, `ThemeToggle`.

Each component: semantic markup where applicable, visible focus rings,
keyboard-operable (Radix primitives), loading/disabled states, and dark/light
theme parity.
