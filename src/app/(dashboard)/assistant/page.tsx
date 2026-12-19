import type { Metadata } from "next";
import { PageHeader } from "@/components/common/page-header";
import { Card, CardContent } from "@/components/ui/card";

export const metadata: Metadata = { title: "AI Assistant" };

export default function AssistantPage() {
  return (
    <div className="space-y-6">
      <PageHeader title="AI Assistant" description="Ask questions grounded in your organisation's project data" />
      <Card>
        <CardContent className="p-6 text-sm text-muted-foreground">
          Assistant interface arrives in Phase 4.
        </CardContent>
      </Card>
    </div>
  );
}
