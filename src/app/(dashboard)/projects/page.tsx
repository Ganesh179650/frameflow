import type { Metadata } from "next";
import { PageHeader } from "@/components/common/page-header";
import { EmptyState } from "@/components/common/empty-state";
import { FolderKanban } from "lucide-react";

export const metadata: Metadata = { title: "Projects" };

export default function ProjectsPage() {
  return (
    <div className="space-y-6">
      <PageHeader title="Projects" description="All client projects across your organisation" />
      <EmptyState
        title="No projects yet"
        description="Create your first project to start tracking tasks, reviews and delivery."
        actionLabel="New project"
        icon={<FolderKanban className="h-6 w-6" />}
      />
    </div>
  );
}
