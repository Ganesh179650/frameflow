import { useQuery } from "@tanstack/react-query";
import { apiFetch } from "@/lib/api-client";

export interface AnalyticsSummary {
  kpis: {
    activeProjects: number;
    totalProjects: number;
    tasksDueThisWeek: number;
    overdueTasks: number;
    openReviews: number;
    criticalReviews: number;
  };
  tasksByStatus: Record<string, number>;
  projectsByHealth: Record<string, number>;
  weeklyCompleted: Array<{ label: string; completed: number }>;
  upcomingDeadlines: Array<{
    id: string;
    name: string;
    clientName: string;
    deadline: string;
    health: string;
    progress: number;
  }>;
  recentTasks: Array<{
    id: string;
    title: string;
    status: string;
    projectName: string;
    updatedAt: string;
  }>;
}

export function useAnalytics() {
  return useQuery({
    queryKey: ["analytics", "summary"],
    queryFn: () => apiFetch<{ data: AnalyticsSummary }>("/api/analytics/summary"),
  });
}
