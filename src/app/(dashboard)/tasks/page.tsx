import type { Metadata } from "next";
import { PageHeader } from "@/components/common/page-header";
import { EmptyState } from "@/components/common/empty-state";
import { CheckSquare } from "lucide-react";

export const metadata: Metadata = { title: "Tasks" };

export default function TasksPage() {
  return (
    <div className="space-y-6">
      <PageHeader title="Tasks" description="Track and move work across your projects" />
      <EmptyState
        title="No tasks yet"
        description="Tasks you create will appear here and on the project board."
        actionLabel="New task"
        icon={<CheckSquare className="h-6 w-6" />}
      />
    </div>
  );
}
