"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import {
  useTasks, useTaskMutations, useMe, type Task, type TaskListResponse,
} from "@/features/tasks/queries";
import { useProjects } from "@/features/projects/queries";
import { TaskFormDialog } from "@/features/tasks/task-form-dialog";
import { PageHeader } from "@/components/common/page-header";
import { StatusBadge, PriorityBadge } from "@/components/common/status-badge";
import { EmptyState } from "@/components/common/empty-state";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { apiFetch } from "@/lib/api-client";
import { formatDate, cn } from "@/lib/utils";
import { toast } from "@/components/ui/sonner";
import {
  Plus, Search, Columns3, Table as TableIcon, MoreHorizontal, Pencil,
  ChevronLeft, ChevronRight, CheckSquare, ArrowRight,
} from "lucide-react";

const PAGE_SIZE = 20;
const STATUSES = ["todo", "in-progress", "review", "done"] as const;
const STATUS_LABELS: Record<string, string> = {
  todo: "To Do", "in-progress": "In Progress", review: "In Review", done: "Done",
};

function useDebounced<T>(value: T, delay = 350): T {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return v;
}

export default function TasksPageClient() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const qc = useQueryClient();

  const q = searchParams.get("q") ?? "";
  const projectId = searchParams.get("projectId") ?? "all";
  const status = searchParams.get("status") ?? "all";
  const priority = searchParams.get("priority") ?? "all";
  const assigneeId = searchParams.get("assigneeId") ?? "all";
  const view = searchParams.get("view") ?? "table";
  const page = parseInt(searchParams.get("page") ?? "1", 10) || 1;

  const [searchInput, setSearchInput] = useState(q);
  const debouncedQ = useDebounced(searchInput);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Task | null>(null);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [bulkStatus, setBulkStatus] = useState("");

  const { data: projectsData } = useProjects({ limit: 100 });
  const { data: meData } = useMe();
  const projects = projectsData?.data ?? [];
  const members = meData?.members ?? [];

  const filters = useMemo(
    () => ({ q: debouncedQ || undefined, projectId, status, priority, assigneeId, page, limit: PAGE_SIZE }),
    [debouncedQ, projectId, status, priority, assigneeId, page],
  );
  const { data, isLoading, isError, refetch } = useTasks(filters);
  const { bulkUpdate } = useTaskMutations();

  // For the board we fetch a larger page of tasks
  const boardFilters = useMemo(
    () => ({ projectId, status, priority, assigneeId, limit: 100 }),
    [projectId, status, priority, assigneeId],
  );
  const { data: boardData } = useTasks(boardFilters);

  const setParam = useCallback(
    (key: string, value: string) => {
      const params = new URLSearchParams(searchParams.toString());
      if (value === "" || value === "all") params.delete(key); else params.set(key, value);
      if (key !== "page") params.delete("page");
      router.replace(`${pathname}?${params.toString()}`, { scroll: false });
    },
    [pathname, router, searchParams],
  );

  useEffect(() => {
    if (debouncedQ !== q) setParam("q", debouncedQ);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedQ]);

  async function moveTask(task: Task, newStatus: Task["status"]) {
    if (task.status === newStatus) return;
    // Optimistic update across all cached task lists
    const caches = qc.getQueriesData<TaskListResponse>({ queryKey: ["tasks"] });
    qc.setQueriesData<TaskListResponse>({ queryKey: ["tasks"] }, (old) => {
      if (!old) return old;
      return { ...old, data: old.data.map((t) => (t.id === task.id ? { ...t, status: newStatus } : t)) };
    });
    try {
      await apiFetch(`/api/tasks/${task.id}`, {
        method: "PATCH",
        body: JSON.stringify({ status: newStatus }),
      });
      toast.success(`Moved "${task.title}" to ${STATUS_LABELS[newStatus]}`);
    } catch (err) {
      caches.forEach(([key, value]) => qc.setQueryData(key, value));
      toast.error(err instanceof Error ? err.message : "Move failed");
    }
  }

  async function applyBulk() {
    if (!bulkStatus || selected.size === 0) return;
    try {
      await bulkUpdate.mutateAsync({
        ids: Array.from(selected),
        patch: { status: bulkStatus as Task["status"] },
      });
      toast.success(`Updated ${selected.size} task${selected.size === 1 ? "" : "s"}`);
      setSelected(new Set());
      setBulkStatus("");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Bulk update failed");
    }
  }

  const tasks = data?.data ?? [];
  const boardTasks = boardData?.data ?? [];
  const totalPages = data?.totalPages ?? 1;
  const allVisibleSelected = tasks.length > 0 && tasks.every((t) => selected.has(t.id));

  return (
    <div className="space-y-5">
      <PageHeader
        title="Tasks"
        description={`${data ? `${data.total} task${data.total === 1 ? "" : "s"}` : "Track work across projects"}`}
        actions={
          <Button size="sm" onClick={() => { setEditing(null); setFormOpen(true); }}>
            <Plus className="h-4 w-4" /> New task
          </Button>
        }
      />

      {/* Filters */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <div className="relative flex-1 sm:max-w-xs">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={searchInput} onChange={(e) => setSearchInput(e.target.value)} placeholder="Search tasks…" aria-label="Search tasks" className="pl-8" />
        </div>
        <Select value={projectId} onValueChange={(v) => setParam("projectId", v)}>
          <SelectTrigger className="w-full lg:w-48" aria-label="Filter by project"><SelectValue placeholder="Project" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All projects</SelectItem>
            {projects.map((p) => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={status} onValueChange={(v) => setParam("status", v)}>
          <SelectTrigger className="w-full lg:w-36" aria-label="Filter by status"><SelectValue placeholder="Status" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All statuses</SelectItem>
            {STATUSES.map((s) => <SelectItem key={s} value={s}>{STATUS_LABELS[s]}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={priority} onValueChange={(v) => setParam("priority", v)}>
          <SelectTrigger className="w-full lg:w-32" aria-label="Filter by priority"><SelectValue placeholder="Priority" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All priorities</SelectItem>
            {["low", "medium", "high"].map((p) => <SelectItem key={p} value={p} className="capitalize">{p}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={assigneeId} onValueChange={(v) => setParam("assigneeId", v)}>
          <SelectTrigger className="w-full lg:w-40" aria-label="Filter by assignee"><SelectValue placeholder="Assignee" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Everyone</SelectItem>
            <SelectItem value="unassigned">Unassigned</SelectItem>
            {members.map((m) => <SelectItem key={m.id} value={m.id}>{m.name}</SelectItem>)}
          </SelectContent>
        </Select>
        <div className="flex rounded-lg border border-border bg-muted/40 p-0.5" role="group" aria-label="View mode">
          <Button variant={view === "table" ? "secondary" : "ghost"} size="icon" className="h-8 w-8" onClick={() => setParam("view", "table")} aria-label="Table view" aria-pressed={view === "table"}>
            <TableIcon className="h-4 w-4" />
          </Button>
          <Button variant={view === "board" ? "secondary" : "ghost"} size="icon" className="h-8 w-8" onClick={() => setParam("view", "board")} aria-label="Board view" aria-pressed={view === "board"}>
            <Columns3 className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Bulk bar */}
      {selected.size > 0 ? (
        <div className="flex flex-wrap items-center gap-3 rounded-lg border border-accent/40 bg-accent-soft/60 px-4 py-2.5 text-sm" role="status">
          <span className="font-medium">{selected.size} selected</span>
          <Select value={bulkStatus} onValueChange={setBulkStatus}>
            <SelectTrigger className="h-8 w-44"><SelectValue placeholder="Move to…" /></SelectTrigger>
            <SelectContent>
              {STATUSES.map((s) => <SelectItem key={s} value={s}>{STATUS_LABELS[s]}</SelectItem>)}
            </SelectContent>
          </Select>
          <Button size="sm" onClick={applyBulk} disabled={!bulkStatus || bulkUpdate.isPending}>
            Apply
          </Button>
          <Button size="sm" variant="ghost" onClick={() => setSelected(new Set())}>Clear</Button>
        </div>
      ) : null}

      {/* Content */}
      {isLoading ? (
        <Card><CardContent className="space-y-3 p-5">
          {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-12 w-full" />)}
        </CardContent></Card>
      ) : isError ? (
        <Card><CardContent className="flex flex-col items-center gap-3 p-10 text-center">
          <p className="text-sm text-muted-foreground">Couldn&apos;t load tasks.</p>
          <Button variant="outline" onClick={() => refetch()}>Retry</Button>
        </CardContent></Card>
      ) : view === "board" ? (
        <BoardView tasks={boardTasks} onMove={moveTask} />
      ) : tasks.length === 0 ? (
        <EmptyState
          title="No tasks found"
          description="Create a task or adjust your filters to see work here."
          actionLabel="New task"
          onAction={() => setFormOpen(true)}
          icon={<CheckSquare className="h-6 w-6" />}
        />
      ) : (
        <>
          <Card>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-10">
                    <Checkbox
                      checked={allVisibleSelected}
                      onCheckedChange={(v) =>
                        setSelected(v ? new Set(tasks.map((t) => t.id)) : new Set())
                      }
                      aria-label="Select all tasks"
                    />
                  </TableHead>
                  <TableHead>Task</TableHead>
                  <TableHead>Project</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Priority</TableHead>
                  <TableHead>Assignee</TableHead>
                  <TableHead>Due</TableHead>
                  <TableHead className="w-10"><span className="sr-only">Actions</span></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {tasks.map((t) => (
                  <TableRow key={t.id} data-state={selected.has(t.id) ? "selected" : undefined}>
                    <TableCell>
                      <Checkbox
                        checked={selected.has(t.id)}
                        onCheckedChange={(v) => {
                          const next = new Set(selected);
                          if (v) next.add(t.id); else next.delete(t.id);
                          setSelected(next);
                        }}
                        aria-label={`Select ${t.title}`}
                      />
                    </TableCell>
                    <TableCell className="max-w-64">
                      <button className="truncate text-left font-medium hover:text-accent" onClick={() => { setEditing(t); setFormOpen(true); }}>
                        {t.title}
                      </button>
                    </TableCell>
                    <TableCell className="text-muted-foreground">{t.projectName}</TableCell>
                    <TableCell><StatusBadge status={t.status} /></TableCell>
                    <TableCell><PriorityBadge priority={t.priority} /></TableCell>
                    <TableCell className="text-muted-foreground">{t.assigneeName ?? "—"}</TableCell>
                    <TableCell className={cn("text-muted-foreground", t.dueDate && new Date(t.dueDate) < new Date() && t.status !== "done" && "text-danger")}>
                      {t.dueDate ? formatDate(t.dueDate) : "—"}
                    </TableCell>
                    <TableCell>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="h-8 w-8" aria-label={`Actions for ${t.title}`}>
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onSelect={() => { setEditing(t); setFormOpen(true); }}>
                            <Pencil className="h-4 w-4" /> Edit
                          </DropdownMenuItem>
                          {STATUSES.filter((s) => s !== t.status).map((s) => (
                            <DropdownMenuItem key={s} onSelect={() => moveTask(t, s)}>
                              <ArrowRight className="h-4 w-4" /> Move to {STATUS_LABELS[s]}
                            </DropdownMenuItem>
                          ))}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>

          {totalPages > 1 ? (
            <div className="flex items-center justify-between text-sm text-muted-foreground">
              <span>Page {page} of {totalPages}</span>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setParam("page", String(page - 1))}>
                  <ChevronLeft className="h-4 w-4" /> Prev
                </Button>
                <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => setParam("page", String(page + 1))}>
                  Next <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          ) : null}
        </>
      )}

      <TaskFormDialog open={formOpen} onOpenChange={setFormOpen} task={editing} />
    </div>
  );
}

function BoardView({ tasks, onMove }: { tasks: Task[]; onMove: (t: Task, s: Task["status"]) => void }) {
  return (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
      {STATUSES.map((status) => {
        const column = tasks.filter((t) => t.status === status);
        return (
          <section key={status} aria-label={`${STATUS_LABELS[status]} column`} className="flex flex-col gap-3">
            <header className="flex items-center justify-between px-1">
              <h2 className="text-sm font-semibold">{STATUS_LABELS[status]}</h2>
              <span className="rounded-full bg-muted px-2 py-0.5 font-mono text-xs text-muted-foreground">{column.length}</span>
            </header>
            <div className="flex min-h-32 flex-1 flex-col gap-2 rounded-xl border border-border/60 bg-surface/40 p-2">
              {column.length === 0 ? (
                <p className="p-3 text-center text-xs text-muted-foreground">No tasks</p>
              ) : (
                column.map((t) => <BoardCard key={t.id} task={t} onMove={onMove} />)
              )}
            </div>
          </section>
        );
      })}
    </div>
  );
}

function BoardCard({ task, onMove }: { task: Task; onMove: (t: Task, s: Task["status"]) => void }) {
  return (
    <article className="glass-card rounded-lg p-3">
      <div className="flex items-start justify-between gap-2">
        <p className="text-sm font-medium leading-snug">{task.title}</p>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="h-7 w-7 shrink-0" aria-label={`Move ${task.title}`}>
              <MoreHorizontal className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <p className="px-2 py-1 text-xs font-semibold text-muted-foreground">Move to</p>
            {STATUSES.filter((s) => s !== task.status).map((s) => (
              <DropdownMenuItem key={s} onSelect={() => onMove(task, s)}>{STATUS_LABELS[s]}</DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      <p className="mt-1 truncate text-xs text-muted-foreground">{task.projectName}</p>
      <div className="mt-2 flex items-center justify-between">
        <PriorityBadge priority={task.priority} />
        <span className={cn("text-xs", task.dueDate && new Date(task.dueDate) < new Date() && task.status !== "done" ? "text-danger" : "text-muted-foreground")}>
          {task.dueDate ? formatDate(task.dueDate) : "No due date"}
        </span>
      </div>
      {task.assigneeName ? <p className="mt-1.5 text-xs text-muted-foreground">{task.assigneeName}</p> : null}
    </article>
  );
}
