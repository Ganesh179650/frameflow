"use client";

import { useState } from "react";
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  BarChart, Bar, PieChart, Pie, Cell,
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import type { AnalyticsSummary } from "@/features/analytics/queries";

const ChartSkeleton = () => <Skeleton className="h-56 w-full" />;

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

const tooltipStyle = {
  background: "hsl(var(--popover))",
  border: "1px solid hsl(var(--border))",
  borderRadius: 8,
  fontSize: 12,
};

interface Props {
  summary: AnalyticsSummary | undefined;
  isLoading: boolean;
}

export default function ChartsSection({ summary, isLoading }: Props) {
  const [range, setRange] = useState<"4w" | "2w">("4w");
  const weekly = summary?.weeklyCompleted ?? [];
  const chartData = range === "2w" ? weekly.slice(-2) : weekly;

  return (
    <>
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
                    <Tooltip contentStyle={tooltipStyle} />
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
                      <Tooltip contentStyle={tooltipStyle} />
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
                  <Tooltip cursor={{ fill: "hsl(var(--muted) / 0.4)" }} contentStyle={tooltipStyle} />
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
    </>
  );
}
