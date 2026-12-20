import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiFetch } from "@/lib/api-client";

export interface Project {
  id: string;
  name: string;
  description: string;
  clientId: string;
  clientName: string;
  status: "planning" | "in-progress" | "in-review" | "on-hold" | "done";
  health: "on-track" | "at-risk" | "off-track";
  progress: number;
  deadline: string | null;
  createdAt: string;
  members?: Array<{ id: string; name: string; email: string; role: string }>;
}

export interface ProjectListResponse {
  data: Project[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface ProjectFilters {
  q?: string;
  status?: string;
  health?: string;
  clientId?: string;
  sort?: string;
  order?: string;
  page?: number;
  limit?: number;
}

export interface Client {
  id: string;
  name: string;
  contactName: string;
  email: string;
}

export function useClients() {
  return useQuery({
    queryKey: ["clients"],
    queryFn: () => apiFetch<{ data: Client[] }>("/api/clients"),
    staleTime: 60_000,
  });
}

export function useProjects(filters: ProjectFilters) {
  const params = new URLSearchParams();
  for (const [k, v] of Object.entries(filters)) {
    if (v !== undefined && v !== "" && v !== "all") params.set(k, String(v));
  }
  return useQuery({
    queryKey: ["projects", filters],
    queryFn: () => apiFetch<ProjectListResponse>(`/api/projects?${params.toString()}`),
  });
}

export function useProject(id: string) {
  return useQuery({
    queryKey: ["project", id],
    queryFn: () => apiFetch<{ data: Project }>(`/api/projects/${id}`),
    enabled: !!id,
  });
}

export function useProjectMutations() {
  const qc = useQueryClient();
  const invalidate = () => {
    qc.invalidateQueries({ queryKey: ["projects"] });
    qc.invalidateQueries({ queryKey: ["project"] });
    qc.invalidateQueries({ queryKey: ["analytics"] });
    qc.invalidateQueries({ queryKey: ["activity"] });
  };

  const create = useMutation({
    mutationFn: (body: Partial<Project> & { clientId: string }) =>
      apiFetch<{ data: { id: string } }>("/api/projects", { method: "POST", body: JSON.stringify(body) }),
    onSuccess: invalidate,
  });
  const update = useMutation({
    mutationFn: ({ id, ...body }: Partial<Project> & { id: string }) =>
      apiFetch(`/api/projects/${id}`, { method: "PATCH", body: JSON.stringify(body) }),
    onSuccess: invalidate,
  });
  const remove = useMutation({
    mutationFn: (id: string) => apiFetch(`/api/projects/${id}`, { method: "DELETE" }),
    onSuccess: invalidate,
  });
  return { create, update, remove };
}
