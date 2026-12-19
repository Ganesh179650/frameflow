import type { Metadata } from "next";
import { PageHeader } from "@/components/common/page-header";
import { Card, CardContent } from "@/components/ui/card";

export const metadata: Metadata = { title: "Settings" };

export default function SettingsPage() {
  return (
    <div className="space-y-6">
      <PageHeader title="Settings" description="Profile, theme and organisation" />
      <Card>
        <CardContent className="p-6 text-sm text-muted-foreground">
          Settings forms arrive in Phase 3.
        </CardContent>
      </Card>
    </div>
  );
}
