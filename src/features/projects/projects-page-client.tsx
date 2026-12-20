"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useProjects, useProjectMutations, type Project } from "@/features/projects/queries";
import { useClients } from "@/features/projects/queries";
import { ProjectFormDialog } from "@/features/projects/project-form-dialog";
import { PageHeader } from "@/components/common/page-header";
import { StatusBadge, HealthBadge } from "@/components/common/status-badge";
import { EmptyState } from "@/components/common/empty-state";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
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
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { Progress } from "@/components/ui/progress";
import { downloadCSV, toCSV } from "@/lib/csv";
import { formatDate } from "@/lib/utils";
import { toast } from "@/components/ui/sonner";
import {
  Plus, Search, LayoutGrid, Table as TableIcon, Download, MoreHorizontal,
  Pencil, Trash2, FolderKanban, ChevronLeft, ChevronRight,
} from "lucide-react";

const PAGE_SIZE = 12;

function useDebounced<T>(value: T, delay = 350): T {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return v;
}

export default function ProjectsPageClient() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const q = searchParams.get("q") ?? "";
  const status = searchParams.get("status") ?? "all";
  const health = searchParams.get("health") ?? "all";
  const clientId = searchParams.get("clientId") ?? "all";
  const sort = searchParams.get("sort") ?? "createdAt";
  const order = searchParams.get("order") ?? "desc";
  const view = searchParams.get("view") ?? "grid";
  const page = parseInt(searchParams.get("page") ?? "1", 10) || 1;

  const [searchInput, setSearchInput] = useState(q);
  const debouncedQ = useDebounced(searchInput);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Project | null>(null);
  const [deleting, setDeleting] = useState<Project | null>(null);

  const { data: clientsData } = useClients();
  const clients = clientsData?.data ?? [];

  const filters = useMemo(
    () => ({ q: debouncedQ || undefined, status, health, clientId, sort, order, page, limit: PAGE_SIZE }),
    [debouncedQ, status, health, clientId, sort, order, page],
  );
  const { data, isLoading, isError, refetch } = useProjects(filters);
  const { remove } = useProjectMutations();

  const setParam = useCallback(
    (key: string, value: string) => {
      const params = new URLSearchParams(searchParams.toString());
      if (value === "" || value === "all") params.delete(key);
      else params.set(key, value);
      if (key !== "page") params.delete("page");
      router.replace(`${pathname}?${params.toString()}`, { scroll: false });
    },
    [pathname, router, searchParams],
  );

  useEffect(() => {
    if (debouncedQ !== q) setParam("q", debouncedQ);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedQ]);

  async function confirmDelete() {
    if (!deleting) return;
    try {
      await remove.mutateAsync(deleting.id);
      toast.success(`Deleted "${deleting.name}"`);
      setDeleting(null);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Delete failed");
    }
  }

  function exportCSV() {
    const rows = (data?.data ?? []).map((p) => ({
      name: p.name, client: p.clientName, status: p.status, health: p.health,
      progress: p.progress, deadline: p.deadline ? formatDate(p.deadline) : "",
    }));
    downloadCSV("frameflow-projects.csv", toCSV(rows));
    toast.success("Exported projects CSV");
  }

  const projects = data?.data ?? [];
  const totalPages = data?.totalPages ?? 1;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Projects"
        description={`${data ? `${data.total} project${data.total === 1 ? "" : "s"}` : "All client projects"}`}
        actions={
          <>
            <Button variant="outline" size="sm" onClick={exportCSV} disabled={!projects.length}>
              <Download className="h-4 w-4" /> CSV
            </Button>
            <Button size="sm" onClick={() => { setEditing(null); setFormOpen(true); }}>
              <Plus className="h-4 w-4" /> New project
            </Button>
          </>
        }
      />

      {/* Filters */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1 sm:max-w-xs">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search projects…"
            aria-label="Search projects"
            className="pl-8"
          />
        </div>
        <Select value={status} onValueChange={(v) => setParam("status", v)}>
          <SelectTrigger className="w-full sm:w-40" aria-label="Filter by status"><SelectValue placeholder="Status" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All statuses</SelectItem>
            {["planning", "in-progress", "in-review", "on-hold", "done"].map((s) => (
              <SelectItem key={s} value={s} className="capitalize">{s.replace("-", " ")}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={health} onValueChange={(v) => setParam("health", v)}>
          <SelectTrigger className="w-full sm:w-36" aria-label="Filter by health"><SelectValue placeholder="Health" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All health</SelectItem>
            {["on-track", "at-risk", "off-track"].map((h) => (
              <SelectItem key={h} value={h} className="capitalize">{h.replace("-", " ")}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={clientId} onValueChange={(v) => setParam("clientId", v)}>
          <SelectTrigger className="w-full sm:w-44" aria-label="Filter by client"><SelectValue placeholder="Client" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All clients</SelectItem>
            {clients.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
          </SelectContent>
        </Select>
        <div className="flex rounded-lg border border-border bg-muted/40 p-0.5" role="group" aria-label="View mode">
          <Button variant={view === "grid" ? "secondary" : "ghost"} size="icon" className="h-8 w-8" onClick={() => setParam("view", "grid")} aria-label="Grid view" aria-pressed={view === "grid"}>
            <LayoutGrid className="h-4 w-4" />
          </Button>
          <Button variant={view === "table" ? "secondary" : "ghost"} size="icon" className="h-8 w-8" onClick={() => setParam("view", "table")} aria-label="Table view" aria-pressed={view === "table"}>
            <TableIcon className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Content */}
      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Card key={i}><CardContent className="space-y-3 p-5"><Skeleton className="h-5 w-2/3" /><Skeleton className="h-3 w-1/2" /><Skeleton className="h-2 w-full" /></CardContent></Card>
          ))}
        </div>
      ) : isError ? (
        <Card><CardContent className="flex flex-col items-center gap-3 p-10 text-center">
          <p className="text-sm text-muted-foreground">Couldn&apos;t load projects.</p>
          <Button variant="outline" onClick={() => refetch()}>Retry</Button>
        </CardContent></Card>
      ) : projects.length === 0 ? (
        <EmptyState
          title={q || status !== "all" || health !== "all" || clientId !== "all" ? "No projects match your filters" : "No projects yet"}
          description={q || status !== "all" || health !== "all" || clientId !== "all" ? "Try adjusting your search or filters." : "Create your first project to start tracking delivery."}
          actionLabel={q || status !== "all" || health !== "all" || clientId !== "all" ? undefined : "New project"}
          onAction={q || status !== "all" || health !== "all" || clientId !== "all" ? undefined : () => setFormOpen(true)}
          icon={<FolderKanban className="h-6 w-6" />}
        />
      ) : view === "grid" ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {projects.map((p) => (
            <ProjectCard key={p.id} project={p} onEdit={() => { setEditing(p); setFormOpen(true); }} onDelete={() => setDeleting(p)} />
          ))}
        </div>
      ) : (
        <Card>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Project</TableHead>
                <TableHead>Client</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Health</TableHead>
                <TableHead className="w-40">Progress</TableHead>
                <TableHead>Deadline</TableHead>
                <TableHead className="w-10"><span className="sr-only">Actions</span></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {projects.map((p) => (
                <TableRow key={p.id}>
                  <TableCell>
                    <Link href={`/projects/${p.id}`} className="font-medium hover:text-accent">{p.name}</Link>
                  </TableCell>
                  <TableCell className="text-muted-foreground">{p.clientName}</TableCell>
                  <TableCell><StatusBadge status={p.status} /></TableCell>
                  <TableCell><HealthBadge health={p.health} /></TableCell>
                  <TableCell><Progress value={p.progress} className="h-1.5" /></TableCell>
                  <TableCell className="text-muted-foreground">{p.deadline ? formatDate(p.deadline) : "—"}</TableCell>
                  <TableCell>
                    <RowActions project={p} onEdit={() => { setEditing(p); setFormOpen(true); }} onDelete={() => setDeleting(p)} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      )}

      {/* Pagination */}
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

      <ProjectFormDialog open={formOpen} onOpenChange={setFormOpen} project={editing} />

      <Dialog open={!!deleting} onOpenChange={(o) => !o && setDeleting(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Delete project?</DialogTitle>
            <DialogDescription>
              This permanently deletes &quot;{deleting?.name}&quot; along with its tasks and review items. This cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleting(null)}>Cancel</Button>
            <Button variant="destructive" onClick={confirmDelete} disabled={remove.isPending}>
              {remove.isPending ? "Deleting…" : "Delete project"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function ProjectCard({ project, onEdit, onDelete }: { project: Project; onEdit: () => void; onDelete: () => void }) {
  return (
    <Card className="flex flex-col transition-shadow hover:shadow-pop">
      <CardContent className="flex flex-1 flex-col gap-3 p-5">
        <div className="flex items-start justify-between gap-2">
          <Link href={`/projects/${project.id}`} className="font-semibold leading-snug hover:text-accent">
            {project.name}
          </Link>
          <RowActions project={project} onEdit={onEdit} onDelete={onDelete} />
        </div>
        <p className="text-sm text-muted-foreground">{project.clientName}</p>
        <div className="flex flex-wrap gap-1.5">
          <StatusBadge status={project.status} />
          <HealthBadge health={project.health} />
        </div>
        <div>
          <div className="mb-1 flex justify-between text-xs text-muted-foreground">
            <span>Progress</span><span className="font-mono">{project.progress}%</span>
          </div>
          <Progress value={project.progress} className="h-1.5" />
        </div>
        <p className="mt-auto text-xs text-muted-foreground">
          {project.deadline ? `Due ${formatDate(project.deadline)}` : "No deadline"}
        </p>
      </CardContent>
    </Card>
  );
}

function RowActions({ project, onEdit, onDelete }: { project: Project; onEdit: () => void; onDelete: () => void }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="h-8 w-8" aria-label={`Actions for ${project.name}`}>
          <MoreHorizontal className="h-4 w-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem asChild>
          <Link href={`/projects/${project.id}`}><Pencil className="h-4 w-4" /> Open</Link>
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={onEdit}><Pencil className="h-4 w-4" /> Edit</DropdownMenuItem>
        <DropdownMenuItem onSelect={onDelete} className="text-danger focus:text-danger">
          <Trash2 className="h-4 w-4" /> Delete
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
