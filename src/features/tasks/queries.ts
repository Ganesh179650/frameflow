import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiFetch } from "@/lib/api-client";

export interface Task {
  id: string;
  title: string;
  description: string;
  projectId: string;
  projectName: string;
  status: "todo" | "in-progress" | "review" | "done";
  priority: "low" | "medium" | "high";
  assigneeId: string | null;
  assigneeName: string | null;
  dueDate: string | null;
  createdAt: string;
}

export interface TaskListResponse {
  data: Task[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface TaskFilters {
  q?: string;
  projectId?: string;
  status?: string;
  priority?: string;
  assigneeId?: string;
  sort?: string;
  order?: string;
  page?: number;
  limit?: number;
}

export interface Member {
  id: string;
  name: string;
  email: string;
  role: "admin" | "member";
}

export function useTasks(filters: TaskFilters) {
  const params = new URLSearchParams();
  for (const [k, v] of Object.entries(filters)) {
    if (v !== undefined && v !== "" && v !== "all") params.set(k, String(v));
  }
  return useQuery({
    queryKey: ["tasks", filters],
    queryFn: () => apiFetch<TaskListResponse>(`/api/tasks?${params.toString()}`),
  });
}

export function useTaskMutations() {
  const qc = useQueryClient();
  const invalidate = () => {
    qc.invalidateQueries({ queryKey: ["tasks"] });
    qc.invalidateQueries({ queryKey: ["analytics"] });
    qc.invalidateQueries({ queryKey: ["activity"] });
  };
  const create = useMutation({
    mutationFn: (body: Partial<Task> & { projectId: string; title: string }) =>
      apiFetch<{ data: { id: string } }>("/api/tasks", { method: "POST", body: JSON.stringify(body) }),
    onSuccess: invalidate,
  });
  const update = useMutation({
    mutationFn: ({ id, ...body }: Partial<Task> & { id: string }) =>
      apiFetch(`/api/tasks/${id}`, { method: "PATCH", body: JSON.stringify(body) }),
    onSuccess: invalidate,
  });
  const remove = useMutation({
    mutationFn: (id: string) => apiFetch(`/api/tasks/${id}`, { method: "DELETE" }),
    onSuccess: invalidate,
  });
  const bulkUpdate = useMutation({
    mutationFn: async ({ ids, patch }: { ids: string[]; patch: Partial<Task> }) => {
      await Promise.all(
        ids.map((id) =>
          apiFetch(`/api/tasks/${id}`, { method: "PATCH", body: JSON.stringify(patch) }),
        ),
      );
    },
    onSuccess: invalidate,
  });
  return { create, update, remove, bulkUpdate };
}

export function useMe() {
  return useQuery({
    queryKey: ["me"],
    queryFn: () =>
      apiFetch<{ user: Member & { organization: { id: string; name: string; inviteCode?: string } | null }; members: Member[] }>(
        "/api/auth/me",
      ),
    staleTime: 5 * 60_000,
    retry: false,
  });
}
