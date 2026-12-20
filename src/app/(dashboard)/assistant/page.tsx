import type { Metadata } from "next";
import { Suspense } from "react";
import AssistantPageClient from "@/features/assistant/assistant-page-client";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = { title: "AI Assistant" };

export default function AssistantPage() {
  return (
    <Suspense fallback={<Skeleton className="h-[32rem] w-full" />}>
      <AssistantPageClient />
    </Suspense>
  );
}
