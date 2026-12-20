"use client";

import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { apiFetch } from "@/lib/api-client";
import type { ClientReport } from "@/lib/ai/schemas";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sparkles, Download, AlertTriangle, CheckCircle2, ArrowRight } from "lucide-react";
import { toast } from "@/components/ui/sonner";

interface Props {
  projectId: string;
  projectName: string;
}

function reportToMarkdown(r: ClientReport, projectName: string): string {
  const section = (title: string, items: string[]) =>
    items.length ? `## ${title}\n\n${items.map((i) => `- ${i}`).join("\n")}\n` : "";
  return `# ${projectName} — Status Report\n\n**${r.headline}**\n\n${r.summary}\n\n${section("Completed", r.completed)}${section("In Progress", r.inProgress)}${section("Risks & Mitigations", r.risks)}${section("Next Steps", r.nextSteps)}`;
}

export function ReportCard({ projectId, projectName }: Props) {
  const [tone, setTone] = useState<"professional" | "friendly" | "executive">("professional");
  const [report, setReport] = useState<ClientReport | null>(null);

  const mutation = useMutation({
    mutationFn: () =>
      apiFetch<{ data: ClientReport }>("/api/ai/report", {
        method: "POST",
        body: JSON.stringify({ projectId, tone }),
      }),
    onSuccess: (res) => setReport(res.data),
    onError: (err) =>
      toast.error(err instanceof Error ? err.message : "Report generation failed"),
  });

  function download() {
    if (!report) return;
    const blob = new Blob([reportToMarkdown(report, projectName)], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${projectName.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-status-report.md`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Report downloaded");
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <Sparkles className="h-4 w-4 text-accent" /> AI Client Report
        </CardTitle>
        <div className="flex items-center gap-2">
          <Select value={tone} onValueChange={(v) => setTone(v as typeof tone)}>
            <SelectTrigger className="h-8 w-32 text-xs" aria-label="Report tone"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="professional">Professional</SelectItem>
              <SelectItem value="friendly">Friendly</SelectItem>
              <SelectItem value="executive">Executive</SelectItem>
            </SelectContent>
          </Select>
          {report ? (
            <Button variant="outline" size="sm" onClick={download}>
              <Download className="h-4 w-4" /> .md
            </Button>
          ) : null}
          <Button
            size="sm"
            onClick={() => mutation.mutate()}
            disabled={mutation.isPending}
          >
            <Sparkles className="h-4 w-4" />
            {mutation.isPending ? "Generating…" : report ? "Regenerate" : "Generate report"}
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        {mutation.isPending ? (
          <div className="space-y-3" aria-busy="true" aria-label="Generating report">
            <Skeleton className="h-5 w-2/3" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-5/6" />
            <div className="grid gap-3 sm:grid-cols-3">
              {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-24" />)}
            </div>
          </div>
        ) : report ? (
          <div className="space-y-4">
            <div>
              <p className="font-semibold">{report.headline}</p>
              <p className="mt-1 text-sm text-muted-foreground">{report.summary}</p>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <ReportSection title="Completed" icon={<CheckCircle2 className="h-4 w-4 text-success" />} items={report.completed} />
              <ReportSection title="In Progress" icon={<ArrowRight className="h-4 w-4 text-accent" />} items={report.inProgress} />
              <ReportSection title="Risks" icon={<AlertTriangle className="h-4 w-4 text-warning" />} items={report.risks} />
            </div>
            {report.nextSteps.length > 0 ? (
              <div>
                <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Next Steps</p>
                <ol className="list-decimal space-y-1 pl-5 text-sm">
                  {report.nextSteps.map((s, i) => <li key={i}>{s}</li>)}
                </ol>
              </div>
            ) : null}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">
            Generate a polished, client-ready status report grounded in this project&apos;s tasks and UI reviews.
          </p>
        )}
      </CardContent>
    </Card>
  );
}

function ReportSection({ title, icon, items }: { title: string; icon: React.ReactNode; items: string[] }) {
  return (
    <div className="rounded-lg border border-border/60 p-3">
      <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        {icon} {title}
      </p>
      {items.length === 0 ? (
        <p className="text-xs text-muted-foreground">None</p>
      ) : (
        <ul className="space-y-1 text-sm">
          {items.map((item, i) => <li key={i} className="flex gap-1.5"><span className="text-muted-foreground">•</span>{item}</li>)}
        </ul>
      )}
    </div>
  );
}
