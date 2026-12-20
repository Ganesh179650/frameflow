"use client";

import { useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { useProject } from "@/features/projects/queries";
import { useTasks } from "@/features/tasks/queries";
import { useReviews } from "@/features/reviews/queries";
import { StatusBadge, HealthBadge, PriorityBadge, SeverityBadge } from "@/components/common/status-badge";
import { PageHeader } from "@/components/common/page-header";
import { EmptyState } from "@/components/common/empty-state";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { UserAvatar } from "@/components/ui/avatar";
import { apiFetch } from "@/lib/api-client";
import { formatDate, formatRelative } from "@/lib/utils";
import { ProjectFormDialog } from "@/features/projects/project-form-dialog";
import { TaskFormDialog } from "@/features/tasks/task-form-dialog";
import { ReviewFormDialog } from "@/features/reviews/review-form-dialog";
import { ReportCard } from "@/features/assistant/report-card";
import { Pencil, Plus, ArrowLeft, CheckSquare, MessageSquareWarning } from "lucide-react";

interface ActivityEvent {
  id: string;
  action: string;
  entityType: string;
  summary: string;
  actorName: string;
  createdAt: string;
}

export default function ProjectDetailClient({ projectId }: { projectId: string }) {
  const { data, isLoading, isError, refetch } = useProject(projectId);
  const { data: tasksData, isLoading: tasksLoading } = useTasks({ projectId, limit: 50 });
  const { data: reviewsData, isLoading: reviewsLoading } = useReviews({ projectId, limit: 50 });
  const [editOpen, setEditOpen] = useState(false);
  const [taskOpen, setTaskOpen] = useState(false);
  const [reviewOpen, setReviewOpen] = useState(false);

  const { data: activityData } = useQuery({
    queryKey: ["activity", "project", projectId],
    queryFn: () => apiFetch<{ data: ActivityEvent[] }>(`/api/activity?entityType=project&entityId=${projectId}`),
  });

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-64" />
        <div className="grid gap-4 sm:grid-cols-3">{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-28" />)}</div>
        <Skeleton className="h-96 w-full" />
      </div>
    );
  }
  if (isError || !data) {
    return (
      <div className="space-y-6">
        <Button variant="outline" size="sm" asChild><Link href="/projects"><ArrowLeft className="h-4 w-4" /> Projects</Link></Button>
        <EmptyState title="Project not found" description="It may have been deleted or you don't have access." />
        <Button variant="outline" onClick={() => refetch()}>Retry</Button>
      </div>
    );
  }

  const p = data.data;
  const tasks = tasksData?.data ?? [];
  const reviews = reviewsData?.data ?? [];
  const activity = activityData?.data ?? [];
  const doneTasks = tasks.filter((t) => t.status === "done").length;
  const openReviews = reviews.filter((r) => r.status === "open" || r.status === "in-progress").length;

  return (
    <div className="space-y-6">
      <div>
        <Button variant="ghost" size="sm" asChild className="mb-2 -ml-2">
          <Link href="/projects"><ArrowLeft className="h-4 w-4" /> All projects</Link>
        </Button>
        <PageHeader
          title={p.name}
          description={`${p.clientName}${p.deadline ? ` · Due ${formatDate(p.deadline)}` : ""}`}
          actions={
            <>
              <Button variant="outline" size="sm" onClick={() => setEditOpen(true)}>
                <Pencil className="h-4 w-4" /> Edit
              </Button>
              <Button size="sm" onClick={() => setTaskOpen(true)}>
                <Plus className="h-4 w-4" /> Add task
              </Button>
            </>
          }
        />
      </div>

      {/* Overview stats */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card><CardContent className="p-5">
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Status</p>
          <div className="mt-2"><StatusBadge status={p.status} /></div>
        </CardContent></Card>
        <Card><CardContent className="p-5">
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Health</p>
          <div className="mt-2"><HealthBadge health={p.health} /></div>
        </CardContent></Card>
        <Card><CardContent className="p-5">
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Progress</p>
          <div className="mt-2 flex items-center gap-3">
            <Progress value={p.progress} className="h-2 flex-1" />
            <span className="font-mono text-sm font-semibold">{p.progress}%</span>
          </div>
        </CardContent></Card>
        <Card><CardContent className="p-5">
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Team</p>
          <div className="mt-2 flex -space-x-2">
            {(p.members ?? []).slice(0, 5).map((m) => (
              <UserAvatar key={m.id} name={m.name} className="h-8 w-8 ring-2 ring-card" />
            ))}
            <span className="ml-3 self-center text-sm text-muted-foreground">{p.members?.length ?? 0} members</span>
          </div>
        </CardContent></Card>
      </div>

      {p.description ? (
        <Card><CardContent className="p-5 text-sm text-muted-foreground">{p.description}</CardContent></Card>
      ) : null}

      <ReportCard projectId={projectId} projectName={p.name} />

      <Tabs defaultValue="tasks">
        <TabsList>
          <TabsTrigger value="tasks">Tasks ({tasks.length})</TabsTrigger>
          <TabsTrigger value="reviews">UI Reviews ({openReviews} open)</TabsTrigger>
          <TabsTrigger value="activity">Activity</TabsTrigger>
        </TabsList>

        <TabsContent value="tasks">
          {tasksLoading ? (
            <div className="space-y-2">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-14 w-full" />)}</div>
          ) : tasks.length === 0 ? (
            <EmptyState title="No tasks yet" description="Add the first task for this project." actionLabel="Add task" onAction={() => setTaskOpen(true)} icon={<CheckSquare className="h-6 w-6" />} />
          ) : (
            <Card>
              <ul className="divide-y divide-border/60">
                {tasks.map((t) => (
                  <li key={t.id} className="flex items-center gap-3 px-5 py-3">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{t.title}</p>
                      <p className="text-xs text-muted-foreground">
                        {t.assigneeName ?? "Unassigned"} · {t.dueDate ? `due ${formatDate(t.dueDate)}` : "no due date"}
                      </p>
                    </div>
                    <PriorityBadge priority={t.priority} />
                    <StatusBadge status={t.status} />
                  </li>
                ))}
              </ul>
              <div className="border-t border-border/60 px-5 py-2 text-xs text-muted-foreground">
                {doneTasks} of {tasks.length} tasks done
              </div>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="reviews">
          {reviewsLoading ? (
            <div className="space-y-2">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-16 w-full" />)}</div>
          ) : reviews.length === 0 ? (
            <EmptyState title="No review items" description="Log UI feedback for this project." actionLabel="Log review" onAction={() => setReviewOpen(true)} icon={<MessageSquareWarning className="h-6 w-6" />} />
          ) : (
            <Card>
              <ul className="divide-y divide-border/60">
                {reviews.map((r) => (
                  <li key={r.id} className="flex items-center gap-3 px-5 py-3">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{r.component}</p>
                      <p className="truncate text-xs text-muted-foreground">{r.description}</p>
                    </div>
                    <SeverityBadge severity={r.severity} />
                    <StatusBadge status={r.status} />
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="activity">
          {activity.length === 0 ? (
            <EmptyState title="No activity yet" description="Project events will appear here." />
          ) : (
            <Card>
              <ul className="divide-y divide-border/60">
                {activity.map((e) => (
                  <li key={e.id} className="flex items-start gap-3 px-5 py-3 text-sm">
                    <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-accent" aria-hidden />
                    <div className="min-w-0 flex-1">
                      <p>{e.summary}</p>
                      <p className="text-xs text-muted-foreground">
                        {e.actorName} · {formatRelative(e.createdAt)}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </TabsContent>
      </Tabs>

      <ProjectFormDialog open={editOpen} onOpenChange={setEditOpen} project={p} />
      <TaskFormDialog open={taskOpen} onOpenChange={setTaskOpen} defaultProjectId={projectId} />
      <ReviewFormDialog open={reviewOpen} onOpenChange={setReviewOpen} defaultProjectId={projectId} />
    </div>
  );
}
