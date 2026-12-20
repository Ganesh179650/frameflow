import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiFetch } from "@/lib/api-client";

export interface ReviewItem {
  id: string;
  projectId: string;
  projectName: string;
  component: string;
  description: string;
  severity: "low" | "medium" | "high" | "critical";
  status: "open" | "in-progress" | "resolved" | "wont-fix";
  screenshotUrl: string;
  reporterName: string;
  assigneeName: string | null;
  createdAt: string;
}

export interface ReviewListResponse {
  data: ReviewItem[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface ReviewFilters {
  projectId?: string;
  status?: string;
  severity?: string;
  page?: number;
  limit?: number;
}

export function useReviews(filters: ReviewFilters) {
  const params = new URLSearchParams();
  for (const [k, v] of Object.entries(filters)) {
    if (v !== undefined && v !== "" && v !== "all") params.set(k, String(v));
  }
  return useQuery({
    queryKey: ["reviews", filters],
    queryFn: () => apiFetch<ReviewListResponse>(`/api/reviews?${params.toString()}`),
  });
}

export function useReviewMutations() {
  const qc = useQueryClient();
  const invalidate = () => {
    qc.invalidateQueries({ queryKey: ["reviews"] });
    qc.invalidateQueries({ queryKey: ["analytics"] });
    qc.invalidateQueries({ queryKey: ["activity"] });
  };
  const create = useMutation({
    mutationFn: (body: Partial<ReviewItem> & { projectId: string; component: string; description: string }) =>
      apiFetch<{ data: { id: string } }>("/api/reviews", { method: "POST", body: JSON.stringify(body) }),
    onSuccess: invalidate,
  });
  const update = useMutation({
    mutationFn: ({ id, ...body }: Partial<ReviewItem> & { id: string }) =>
      apiFetch(`/api/reviews/${id}`, { method: "PATCH", body: JSON.stringify(body) }),
    onSuccess: invalidate,
  });
  return { create, update };
}
