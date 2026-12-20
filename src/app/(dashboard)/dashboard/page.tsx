"use client";

import { useState } from "react";
import Link from "next/link";
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  BarChart, Bar,
  PieChart, Pie, Cell,
} from "recharts";
import { useAnalytics } from "@/features/analytics/queries";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/common/status-badge";
import { EmptyState } from "@/components/common/empty-state";
import { PageHeader } from "@/components/common/page-header";
import { formatDate, formatRelative } from "@/lib/utils";
import { FolderKanban, CalendarClock, AlertTriangle, MessageSquareWarning, ArrowRight } from "lucide-react";

const ChartSkeleton = () => <Skeleton className="h-56 w-full" />;

const KPIS = [
  { key: "activeProjects", label: "Active projects", icon: FolderKanban, href: "/projects" },
  { key: "tasksDueThisWeek", label: "Tasks due this week", icon: CalendarClock, href: "/tasks" },
  { key: "overdueTasks", label: "Overdue tasks", icon: AlertTriangle, href: "/tasks" },
  { key: "openReviews", label: "Open UI issues", icon: MessageSquareWarning, href: "/reviews" },
] as const;

const HEALTH_COLORS: Record<string, string> = {
  "on-track": "hsl(var(--success))",
  "at-risk": "hsl(var(--warning))",
  "off-track": "hsl(var(--danger))",
};

const STATUS_COLORS: Record<string, string> = {
  todo: "hsl(var(--muted-foreground))",
  "in-progress": "hsl(var(--accent))",
  review: "hsl(var(--warning))",
  done: "hsl(var(--success))",
};

export default function DashboardPage() {
  const { data, isLoading, isError, refetch } = useAnalytics();
  const [range, setRange] = useState<"4w" | "2w">("4w");

  const summary = data?.data;
  const weekly = summary?.weeklyCompleted ?? [];
  const chartData = range === "2w" ? weekly.slice(-2) : weekly;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Dashboard"
        description="Portfolio overview and delivery health"
        actions={
          <Button variant="outline" size="sm" asChild>
            <Link href="/projects">View projects <ArrowRight className="h-4 w-4" /></Link>
          </Button>
        }
      />

      {isError ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-3 p-10 text-center">
            <p className="text-sm text-muted-foreground">Couldn&apos;t load dashboard data.</p>
            <Button variant="outline" onClick={() => refetch()}>Retry</Button>
          </CardContent>
        </Card>
      ) : null}

      {/* KPI cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {KPIS.map((kpi) => {
          const value = summary?.kpis[kpi.key as keyof typeof summary.kpis];
          const Icon = kpi.icon;
          return (
            <Link key={kpi.key} href={kpi.href} className="group">
              <Card className="h-full transition-shadow group-hover:shadow-pop">
                <CardContent className="flex items-center gap-4 p-5">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-accent-soft text-accent">
                    <Icon className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-xs font-medium uppercase tracking-wide text-muted-foreground">
                      {kpi.label}
                    </p>
                    {isLoading ? (
                      <Skeleton className="mt-1.5 h-7 w-12" />
                    ) : (
                      <p className="font-mono text-2xl font-bold">{value ?? 0}</p>
                    )}
                  </div>
                </CardContent>
              </Card>
            </Link>
          );
        })}
      </div>

      {/* Charts row */}
      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="flex-row items-center justify-between space-y-0">
            <div>
              <CardTitle>Tasks completed per week</CardTitle>
              <CardDescription>Last 4 weeks of delivery throughput</CardDescription>
            </div>
            <div className="flex gap-1" role="group" aria-label="Chart range">
              {(["2w", "4w"] as const).map((r) => (
                <Button
                  key={r}
                  size="sm"
                  variant={range === r ? "secondary" : "ghost"}
                  onClick={() => setRange(r)}
                  aria-pressed={range === r}
                >
                  {r === "2w" ? "2W" : "4W"}
                </Button>
              ))}
            </div>
          </CardHeader>
          <CardContent>
            {isLoading ? <ChartSkeleton /> : (
              <div className="h-56" role="img" aria-label="Area chart of tasks completed per week">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={chartData} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                    <defs>
                      <linearGradient id="completedFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="hsl(var(--accent))" stopOpacity={0.35} />
                        <stop offset="100%" stopColor="hsl(var(--accent))" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                    <XAxis dataKey="label" tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} />
                    <Tooltip
                      contentStyle={{
                        background: "hsl(var(--popover))",
                        border: "1px solid hsl(var(--border))",
                        borderRadius: 8,
                        fontSize: 12,
                      }}
                    />
                    <Area type="monotone" dataKey="completed" name="Completed" stroke="hsl(var(--accent))" strokeWidth={2} fill="url(#completedFill)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Project health</CardTitle>
            <CardDescription>Active projects by health</CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? <ChartSkeleton /> : (
              <div className="flex items-center gap-4">
                <div className="h-44 w-44 shrink-0" role="img" aria-label="Donut chart of project health">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={Object.entries(summary?.projectsByHealth ?? {}).map(([k, v]) => ({ name: k, value: v }))}
                        dataKey="value"
                        nameKey="name"
                        innerRadius={48}
                        outerRadius={70}
                        paddingAngle={3}
                        strokeWidth={0}
                      >
                        {Object.keys(HEALTH_COLORS).map((h) => (
                          <Cell key={h} fill={HEALTH_COLORS[h]} />
                        ))}
                      </Pie>
                      <Tooltip
                        contentStyle={{
                          background: "hsl(var(--popover))",
                          border: "1px solid hsl(var(--border))",
                          borderRadius: 8,
                          fontSize: 12,
                        }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <ul className="space-y-2 text-sm">
                  {Object.entries(HEALTH_COLORS).map(([h, color]) => (
                    <li key={h} className="flex items-center gap-2">
                      <span className="h-2.5 w-2.5 rounded-full" style={{ background: color }} aria-hidden />
                      <span className="capitalize text-muted-foreground">{h.replace("-", " ")}</span>
                      <span className="ml-auto font-mono font-semibold">
                        {summary?.projectsByHealth[h] ?? 0}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        {/* Tasks by status */}
        <Card>
          <CardHeader>
            <CardTitle>Tasks by status</CardTitle>
            <CardDescription>All tasks in your organisation</CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? <ChartSkeleton /> : (
              <div className="h-48" role="img" aria-label="Bar chart of tasks by status">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={["todo", "in-progress", "review", "done"].map((s) => ({
                      status: s === "in-progress" ? "In progress" : s[0].toUpperCase() + s.slice(1),
                      count: summary?.tasksByStatus[s] ?? 0,
                    }))}
                    margin={{ top: 4, right: 4, left: -22, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                    <XAxis dataKey="status" tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} />
                    <Tooltip
                      cursor={{ fill: "hsl(var(--muted) / 0.4)" }}
                      contentStyle={{
                        background: "hsl(var(--popover))",
                        border: "1px solid hsl(var(--border))",
                        borderRadius: 8,
                        fontSize: 12,
                      }}
                    />
                    <Bar dataKey="count" name="Tasks" radius={[6, 6, 0, 0]}>
                      {["todo", "in-progress", "review", "done"].map((s) => (
                        <Cell key={s} fill={STATUS_COLORS[s]} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Upcoming deadlines */}
        <Card>
          <CardHeader className="flex-row items-center justify-between space-y-0">
            <CardTitle>Upcoming deadlines</CardTitle>
            <Button variant="ghost" size="sm" asChild>
              <Link href="/projects">All</Link>
            </Button>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-3">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-12 w-full" />)}</div>
            ) : (summary?.upcomingDeadlines.length ?? 0) === 0 ? (
              <EmptyState title="No deadlines this week" description="Projects with deadlines in the next 7 days appear here." />
            ) : (
              <ul className="space-y-3">
                {summary?.upcomingDeadlines.map((p) => (
                  <li key={p.id}>
                    <Link href={`/projects/${p.id}`} className="group flex items-center gap-3 rounded-lg p-2 transition-colors hover:bg-muted/50">
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium group-hover:text-accent">{p.name}</p>
                        <p className="truncate text-xs text-muted-foreground">{p.clientName} · due {formatDate(p.deadline)}</p>
                      </div>
                      <Badge variant={p.health === "on-track" ? "success" : p.health === "at-risk" ? "warning" : "danger"}>
                        {p.health.replace("-", " ")}
                      </Badge>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        {/* Recent activity */}
        <Card>
          <CardHeader>
            <CardTitle>Recent activity</CardTitle>
            <CardDescription>Latest task updates</CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-3">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-10 w-full" />)}</div>
            ) : (summary?.recentTasks.length ?? 0) === 0 ? (
              <EmptyState title="No activity yet" description="Task updates will appear here." />
            ) : (
              <ul className="space-y-3">
                {summary?.recentTasks.map((t) => (
                  <li key={t.id} className="flex items-start gap-3 text-sm">
                    <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-accent" aria-hidden />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium">{t.title}</p>
                      <p className="text-xs text-muted-foreground">
                        {t.projectName} · {formatRelative(t.updatedAt)}
                      </p>
                    </div>
                    <StatusBadge status={t.status} />
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
