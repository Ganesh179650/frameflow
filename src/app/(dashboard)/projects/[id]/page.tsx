import type { Metadata } from "next";
import ProjectDetailClient from "@/features/projects/project-detail-client";

export const metadata: Metadata = { title: "Project" };

export default function ProjectDetailPage({ params }: { params: { id: string } }) {
  return <ProjectDetailClient projectId={params.id} />;
}
