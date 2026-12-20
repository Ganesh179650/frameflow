"use client";

import { useCallback, useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { useReviews, type ReviewItem, type ReviewListResponse } from "@/features/reviews/queries";
import { useProjects } from "@/features/projects/queries";
import { ReviewFormDialog } from "@/features/reviews/review-form-dialog";
import { TicketDialog } from "@/features/assistant/ticket-dialog";
import { PageHeader } from "@/components/common/page-header";
import { SeverityBadge, StatusBadge } from "@/components/common/status-badge";
import { EmptyState } from "@/components/common/empty-state";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { apiFetch } from "@/lib/api-client";
import { formatRelative, cn } from "@/lib/utils";
import { toast } from "@/components/ui/sonner";
import { Plus, MessageSquareWarning, ExternalLink, CheckCircle2, RotateCcw } from "lucide-react";

const STATUSES = ["open", "in-progress", "resolved", "wont-fix"] as const;
const SEVERITIES = ["low", "medium", "high", "critical"] as const;
const STATUS_LABELS: Record<string, string> = {
  open: "Open", "in-progress": "In Progress", resolved: "Resolved", "wont-fix": "Won't Fix",
};

export default function ReviewsPageClient() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const qc = useQueryClient();

  const projectId = searchParams.get("projectId") ?? "all";
  const status = searchParams.get("status") ?? "all";
  const severity = searchParams.get("severity") ?? "all";
  const page = parseInt(searchParams.get("page") ?? "1", 10) || 1;

  const [formOpen, setFormOpen] = useState(false);
  const { data: projectsData } = useProjects({ limit: 100 });
  const projects = projectsData?.data ?? [];

  const filters = useMemo(
    () => ({ projectId, status, severity, page, limit: 20 }),
    [projectId, status, severity, page],
  );
  const { data, isLoading, isError, refetch } = useReviews(filters);

  const setParam = useCallback(
    (key: string, value: string) => {
      const params = new URLSearchParams(searchParams.toString());
      if (value === "" || value === "all") params.delete(key); else params.set(key, value);
      if (key !== "page") params.delete("page");
      router.replace(`${pathname}?${params.toString()}`, { scroll: false });
    },
    [pathname, router, searchParams],
  );

  async function setStatus(item: ReviewItem, newStatus: ReviewItem["status"]) {
    const caches = qc.getQueriesData<ReviewListResponse>({ queryKey: ["reviews"] });
    qc.setQueriesData<ReviewListResponse>({ queryKey: ["reviews"] }, (old) => {
      if (!old) return old;
      return { ...old, data: old.data.map((r) => (r.id === item.id ? { ...r, status: newStatus } : r)) };
    });
    try {
      await apiFetch(`/api/reviews/${item.id}`, { method: "PATCH", body: JSON.stringify({ status: newStatus }) });
      toast.success(newStatus === "resolved" ? `Resolved "${item.component}"` : `Reopened "${item.component}"`);
    } catch (err) {
      caches.forEach(([key, value]) => qc.setQueryData(key, value));
      toast.error(err instanceof Error ? err.message : "Update failed");
    }
  }

  const items = data?.data ?? [];
  const filtered = projectId !== "all" || status !== "all" || severity !== "all";

  return (
    <div className="space-y-5">
      <PageHeader
        title="UI Reviews"
        description={`${data ? `${data.total} review item${data.total === 1 ? "" : "s"}` : "Design and QA feedback"}`}
        actions={
          <Button size="sm" onClick={() => setFormOpen(true)}>
            <Plus className="h-4 w-4" /> Log review
          </Button>
        }
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <Select value={projectId} onValueChange={(v) => setParam("projectId", v)}>
          <SelectTrigger className="w-full sm:w-56" aria-label="Filter by project"><SelectValue placeholder="Project" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All projects</SelectItem>
            {projects.map((p) => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={status} onValueChange={(v) => setParam("status", v)}>
          <SelectTrigger className="w-full sm:w-40" aria-label="Filter by status"><SelectValue placeholder="Status" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All statuses</SelectItem>
            {STATUSES.map((s) => <SelectItem key={s} value={s}>{STATUS_LABELS[s]}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={severity} onValueChange={(v) => setParam("severity", v)}>
          <SelectTrigger className="w-full sm:w-36" aria-label="Filter by severity"><SelectValue placeholder="Severity" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All severities</SelectItem>
            {SEVERITIES.map((s) => <SelectItem key={s} value={s} className="capitalize">{s}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      {isLoading ? (
        <div className="space-y-3">{Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-28 w-full" />)}</div>
      ) : isError ? (
        <Card><CardContent className="flex flex-col items-center gap-3 p-10 text-center">
          <p className="text-sm text-muted-foreground">Couldn&apos;t load review items.</p>
          <Button variant="outline" onClick={() => refetch()}>Retry</Button>
        </CardContent></Card>
      ) : items.length === 0 ? (
        <EmptyState
          title={filtered ? "No review items match your filters" : "No UI reviews yet"}
          description={filtered ? "Try adjusting your filters." : "Log design or QA feedback to track it through to resolution."}
          actionLabel={filtered ? undefined : "Log review"}
          onAction={filtered ? undefined : () => setFormOpen(true)}
          icon={<MessageSquareWarning className="h-6 w-6" />}
        />
      ) : (
        <ul className="space-y-3">
          {items.map((r) => (
            <li key={r.id}>
              <Card className={cn("transition-shadow hover:shadow-pop", r.status === "resolved" && "opacity-70")}>
                <CardContent className="flex flex-col gap-3 p-5 sm:flex-row sm:items-start">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-semibold">{r.component}</h3>
                      <SeverityBadge severity={r.severity} />
                      <StatusBadge status={r.status} />
                    </div>
                    <p className="mt-1.5 text-sm text-muted-foreground">{r.projectName}</p>
                    <p className="mt-2 text-sm leading-relaxed">{r.description}</p>
                    <p className="mt-2 text-xs text-muted-foreground">
                      Reported by {r.reporterName} · {formatRelative(r.createdAt)}
                      {r.assigneeName ? ` · Assigned to ${r.assigneeName}` : ""}
                    </p>
                    {r.screenshotUrl ? (
                      <a href={r.screenshotUrl} target="_blank" rel="noopener noreferrer"
                        className="mt-2 inline-flex items-center gap-1 text-xs text-accent hover:underline">
                        View screenshot <ExternalLink className="h-3 w-3" />
                      </a>
                    ) : null}
                  </div>
                  <div className="flex shrink-0 gap-2">
                    <TicketDialog reviewId={r.id} component={r.component} />
                    {r.status === "resolved" || r.status === "wont-fix" ? (
                      <Button variant="outline" size="sm" onClick={() => setStatus(r, "open")}>
                        <RotateCcw className="h-3.5 w-3.5" /> Reopen
                      </Button>
                    ) : (
                      <Button variant="outline" size="sm" onClick={() => setStatus(r, "resolved")}>
                        <CheckCircle2 className="h-3.5 w-3.5" /> Resolve
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            </li>
          ))}
        </ul>
      )}

      <ReviewFormDialog open={formOpen} onOpenChange={setFormOpen} />
    </div>
  );
}
