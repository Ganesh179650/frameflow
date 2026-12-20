"use client";

import Link from "next/link";
import dynamic from "next/dynamic";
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

// recharts (~100 kB) is code-split: charts load after the KPI shell renders.
const ChartsSection = dynamic(() => import("@/features/analytics/charts-section"), {
  ssr: false,
  loading: () => (
    <div className="grid gap-4 lg:grid-cols-3">
      <Skeleton className="h-72 lg:col-span-2" />
      <Skeleton className="h-72" />
      <Skeleton className="h-64 lg:col-span-3" />
    </div>
  ),
});

const KPIS = [
  { key: "activeProjects", label: "Active projects", icon: FolderKanban, href: "/projects" },
  { key: "tasksDueThisWeek", label: "Tasks due this week", icon: CalendarClock, href: "/tasks" },
  { key: "overdueTasks", label: "Overdue tasks", icon: AlertTriangle, href: "/tasks" },
  { key: "openReviews", label: "Open UI issues", icon: MessageSquareWarning, href: "/reviews" },
] as const;

export default function DashboardPage() {
  const { data, isLoading, isError, refetch } = useAnalytics();
  const summary = data?.data;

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
      <div className="stagger grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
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

      <ChartsSection summary={summary} isLoading={isLoading} />

      <div className="grid gap-4 lg:grid-cols-2">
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
