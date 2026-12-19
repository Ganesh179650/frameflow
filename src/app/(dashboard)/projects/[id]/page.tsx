import type { Metadata } from "next";
import { PageHeader } from "@/components/common/page-header";
import { EmptyState } from "@/components/common/empty-state";
import { FolderKanban } from "lucide-react";

export const metadata: Metadata = { title: "Project" };

export default function ProjectDetailPage() {
  return (
    <div className="space-y-6">
      <PageHeader title="Project" description="Project overview, tasks and reviews" />
      <EmptyState
        title="Project not found"
        description="This project may have been deleted or you don't have access."
        icon={<FolderKanban className="h-6 w-6" />}
      />
    </div>
  );
}
