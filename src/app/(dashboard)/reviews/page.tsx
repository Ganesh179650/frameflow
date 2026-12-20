import type { Metadata } from "next";
import { Suspense } from "react";
import ReviewsPageClient from "@/features/reviews/reviews-page-client";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = { title: "UI Reviews" };

export default function ReviewsPage() {
  return (
    <Suspense fallback={<div className="space-y-3">{Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-28 w-full" />)}</div>}>
      <ReviewsPageClient />
    </Suspense>
  );
}
