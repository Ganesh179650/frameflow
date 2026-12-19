import type { Metadata } from "next";
import { PageHeader } from "@/components/common/page-header";
import { EmptyState } from "@/components/common/empty-state";
import { MessageSquareWarning } from "lucide-react";

export const metadata: Metadata = { title: "UI Reviews" };

export default function ReviewsPage() {
  return (
    <div className="space-y-6">
      <PageHeader title="UI Reviews" description="Design and QA feedback across all projects" />
      <EmptyState
        title="No review items yet"
        description="Log design feedback here and resolve it with your team."
        actionLabel="New review item"
        icon={<MessageSquareWarning className="h-6 w-6" />}
      />
    </div>
  );
}
