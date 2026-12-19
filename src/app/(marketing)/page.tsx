import type { Metadata } from "next";
import Link from "next/link";
import {
  Workflow,
  Sparkles,
  KanbanSquare,
  MessageSquareWarning,
  BarChart3,
  ShieldCheck,
  ArrowRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Frameflow — AI-powered project & UI review management for agencies",
};

const FEATURES = [
  {
    icon: KanbanSquare,
    title: "Projects & tasks, end to end",
    body: "Track clients, projects, milestones and tasks with statuses, priorities and due dates — in a fast table or an accessible kanban board.",
  },
  {
    icon: MessageSquareWarning,
    title: "UI review feedback, tamed",
    body: "Collect design and QA feedback in one place with severity and workflow states, then turn messy comments into clean dev tickets with AI.",
  },
  {
    icon: Sparkles,
    title: "AI grounded in your data",
    body: "Ask questions like “what's at risk this week?” and get answers built from your organisation's real projects, tasks and reviews — not guesses.",
  },
  {
    icon: BarChart3,
    title: "Delivery visibility",
    body: "KPI dashboards, burndown-style charts and health signals so PMs and account managers always know where every project stands.",
  },
  {
    icon: ShieldCheck,
    title: "Secure by design",
    body: "Organisation-scoped data, role-based permissions, encrypted sessions and rate-limited APIs. Your clients' data stays yours.",
  },
  {
    icon: Workflow,
    title: "Built for agencies",
    body: "Invite your whole team, assign reviews to developers and designers, and generate polished client status reports in one click.",
  },
];

const STATS = [
  { value: "14", label: "project fields tracked per engagement" },
  { value: "3", label: "AI-powered workflows" },
  { value: "100%", label: "of answers grounded in your data" },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-background">
      {/* Nav */}
      <header className="sticky top-0 z-50 border-b border-border/60 bg-background/70 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent text-accent-foreground">
              <Workflow className="h-4 w-4" />
            </div>
            <span className="text-lg font-bold tracking-tight">
              Frame<span className="text-accent">flow</span>
            </span>
          </Link>
          <nav className="flex items-center gap-2">
            <Button variant="ghost" asChild>
              <Link href="/design-system">Design system</Link>
            </Button>
            <Button variant="ghost" asChild>
              <Link href="/login">Log in</Link>
            </Button>
            <Button asChild>
              <Link href="/register">Get started</Link>
            </Button>
          </nav>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="grid-pattern pointer-events-none absolute inset-0 opacity-60 [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,black,transparent)]" />
        <div className="relative mx-auto max-w-6xl px-4 pb-20 pt-20 sm:px-6 sm:pt-28">
          <div className="mx-auto max-w-3xl text-center">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-border bg-surface/60 px-4 py-1.5 text-xs font-medium text-muted-foreground">
              <Sparkles className="h-3.5 w-3.5 text-accent" />
              AI assistant grounded in your project data
            </div>
            <h1 className="text-4xl font-extrabold tracking-tight sm:text-6xl">
              Ship better UI, <span className="text-gradient-accent">faster.</span>
            </h1>
            <p className="mx-auto mt-6 max-w-2xl text-lg text-muted-foreground">
              Frameflow unifies clients, projects, tasks and design review feedback for web and UI
              agencies — and an AI assistant that answers questions using your real delivery data.
            </p>
            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Button size="lg" asChild>
                <Link href="/register">
                  Start free <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
              <Button size="lg" variant="outline" asChild>
                <Link href="/login">Try the demo account</Link>
              </Button>
            </div>
          </div>

          {/* Product preview */}
          <div className="mx-auto mt-16 max-w-4xl">
            <Card className="overflow-hidden">
              <div className="flex items-center gap-2 border-b border-border/60 px-4 py-3">
                <span className="h-2.5 w-2.5 rounded-full bg-danger/70" />
                <span className="h-2.5 w-2.5 rounded-full bg-warning/70" />
                <span className="h-2.5 w-2.5 rounded-full bg-success/70" />
                <span className="ml-3 font-mono text-xs text-muted-foreground">app.frameflow.io/dashboard</span>
              </div>
              <CardContent className="grid-pattern bg-surface/40 p-6 sm:p-8">
                <div className="grid gap-4 sm:grid-cols-3">
                  {[
                    { label: "Active projects", value: "14", delta: "+2 this month" },
                    { label: "Tasks due this week", value: "9", delta: "3 overdue" },
                    { label: "Open UI issues", value: "17", delta: "5 critical" },
                  ].map((kpi) => (
                    <div key={kpi.label} className="glass-card rounded-xl p-4">
                      <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{kpi.label}</p>
                      <p className="mt-1 font-mono text-2xl font-bold">{kpi.value}</p>
                      <p className="mt-1 text-xs text-muted-foreground">{kpi.delta}</p>
                    </div>
                  ))}
                </div>
                <div className="mt-4 grid gap-4 sm:grid-cols-5">
                  <div className="glass-card rounded-xl p-4 sm:col-span-3">
                    <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Tasks completed per week</p>
                    <svg viewBox="0 0 300 80" className="mt-3 h-20 w-full" aria-hidden="true">
                      <defs>
                        <linearGradient id="area" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="hsl(var(--accent))" stopOpacity="0.4" />
                          <stop offset="100%" stopColor="hsl(var(--accent))" stopOpacity="0" />
                        </linearGradient>
                      </defs>
                      <path d="M0 60 Q30 52 60 55 T120 40 T180 44 T240 28 T300 18 L300 80 L0 80 Z" fill="url(#area)" />
                      <path d="M0 60 Q30 52 60 55 T120 40 T180 44 T240 28 T300 18" fill="none" stroke="hsl(var(--accent))" strokeWidth="2" />
                    </svg>
                  </div>
                  <div className="glass-card flex items-center justify-center rounded-xl p-4 sm:col-span-2">
                    <div className="text-center">
                      <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Project health</p>
                      <p className="mt-2 font-mono text-3xl font-bold text-success">78%</p>
                      <p className="mt-1 text-xs text-muted-foreground">on-track across portfolio</p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* Stats */}
      <section className="border-y border-border/60 bg-surface/40">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 sm:grid-cols-3 sm:px-6">
          {STATS.map((s) => (
            <div key={s.label} className="text-center">
              <p className="font-mono text-3xl font-bold text-accent">{s.value}</p>
              <p className="mt-1 text-sm text-muted-foreground">{s.label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Features */}
      <section className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-3xl font-bold tracking-tight">Everything an agency needs to deliver</h2>
          <p className="mt-3 text-muted-foreground">
            One workspace for project managers, designers and developers — with AI doing the tedious parts.
          </p>
        </div>
        <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((f) => (
            <Card key={f.title} className="transition-shadow hover:shadow-pop">
              <CardContent className="p-6">
                <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-lg bg-accent-soft text-accent">
                  <f.icon className="h-5 w-5" />
                </div>
                <h3 className="font-semibold">{f.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{f.body}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section className="border-t border-border/60 bg-surface/30">
        <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
          <h2 className="text-center text-3xl font-bold tracking-tight">How it works</h2>
          <div className="mt-12 grid gap-8 md:grid-cols-3">
            {[
              {
                step: "01",
                title: "Invite your team",
                body: "Create your organisation, share an invite code, and your PMs, designers and developers are in within minutes.",
              },
              {
                step: "02",
                title: "Run projects in one place",
                body: "Clients, projects, tasks and UI review items live side by side — always scoped to your organisation.",
              },
              {
                step: "03",
                title: "Let AI accelerate delivery",
                body: "Ask the assistant anything about your portfolio, turn review comments into tickets, and draft client reports instantly.",
              },
            ].map((s) => (
              <div key={s.step} className="text-center">
                <p className="font-mono text-sm font-bold text-accent">{s.step}</p>
                <h3 className="mt-2 text-lg font-semibold">{s.title}</h3>
                <p className="mt-2 text-sm text-muted-foreground">{s.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
        <Card className="relative overflow-hidden text-center">
          <div className="grid-pattern absolute inset-0 opacity-40" />
          <CardContent className="relative p-10 sm:p-16">
            <h2 className="text-3xl font-bold tracking-tight">Ready to streamline delivery?</h2>
            <p className="mx-auto mt-3 max-w-xl text-muted-foreground">
              Spin up your agency workspace in under a minute. No credit card required for the demo.
            </p>
            <div className="mt-6 flex justify-center gap-3">
              <Button size="lg" asChild>
                <Link href="/register">Create workspace</Link>
              </Button>
              <Button size="lg" variant="outline" asChild>
                <Link href="/login">Log in</Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </section>

      <footer className="border-t border-border/60">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 py-8 text-sm text-muted-foreground sm:flex-row sm:px-6">
          <p>© {new Date().getFullYear()} Frameflow. Built for agencies that ship.</p>
          <div className="flex gap-6">
            <Link href="/design-system" className="hover:text-foreground">Design system</Link>
            <Link href="/login" className="hover:text-foreground">Log in</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
