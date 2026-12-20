import type { Metadata } from "next";
import { Suspense } from "react";
import TasksPageClient from "@/features/tasks/tasks-page-client";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = { title: "Tasks" };

export default function TasksPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-5">
          <Skeleton className="h-8 w-40" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-96 w-full" />
        </div>
      }
    >
      <TasksPageClient />
    </Suspense>
  );
}
