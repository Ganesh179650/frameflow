"use client";

import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { apiFetch } from "@/lib/api-client";
import type { DevTicket } from "@/lib/ai/schemas";
import { Button } from "@/components/ui/button";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Sparkles, Wand2 } from "lucide-react";
import { toast } from "@/components/ui/sonner";

interface Props {
  reviewId: string;
  component: string;
}

export function TicketDialog({ reviewId, component }: Props) {
  const [open, setOpen] = useState(false);
  const [ticket, setTicket] = useState<DevTicket | null>(null);

  const mutation = useMutation({
    mutationFn: () =>
      apiFetch<{ data: DevTicket }>("/api/ai/ticket", {
        method: "POST",
        body: JSON.stringify({ reviewId }),
      }),
    onSuccess: (res) => setTicket(res.data),
    onError: (err) => toast.error(err instanceof Error ? err.message : "Ticket generation failed"),
  });

  return (
    <>
      <Button
        variant="ghost"
        size="sm"
        className="h-7 px-2 text-xs"
        onClick={() => {
          setOpen(true);
          setTicket(null);
          mutation.mutate();
        }}
      >
        <Wand2 className="h-3.5 w-3.5" /> AI ticket
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[85vh] max-w-2xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-accent" /> Dev ticket — {component}
            </DialogTitle>
            <DialogDescription>
              AI-structured ticket generated from this review item.
            </DialogDescription>
          </DialogHeader>

          {mutation.isPending ? (
            <div className="space-y-3" aria-busy="true" aria-label="Generating ticket">
              <Skeleton className="h-6 w-1/2" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-5/6" />
              <Skeleton className="h-20 w-full" />
            </div>
          ) : ticket ? (
            <div className="space-y-4 text-sm">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Title</p>
                <p className="font-medium">{ticket.title}</p>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-lg border border-border/60 p-3">
                  <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Expected</p>
                  <p>{ticket.expected}</p>
                </div>
                <div className="rounded-lg border border-border/60 p-3">
                  <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Actual</p>
                  <p>{ticket.actual}</p>
                </div>
              </div>
              <div>
                <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Steps to reproduce</p>
                <ol className="list-decimal space-y-1 pl-5">
                  {ticket.stepsToReproduce.map((s, i) => <li key={i}>{s}</li>)}
                </ol>
              </div>
              <div>
                <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Acceptance criteria</p>
                <ul className="list-disc space-y-1 pl-5">
                  {ticket.acceptanceCriteria.map((s, i) => <li key={i}>{s}</li>)}
                </ul>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="outline" className="capitalize">Suggested severity: {ticket.severitySuggestion}</Badge>
              </div>
              {ticket.a11yConsiderations.length > 0 ? (
                <div>
                  <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Accessibility</p>
                  <ul className="list-disc space-y-1 pl-5 text-muted-foreground">
                    {ticket.a11yConsiderations.map((s, i) => <li key={i}>{s}</li>)}
                  </ul>
                </div>
              ) : null}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">Could not generate a ticket.</p>
          )}

          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Close</Button>
            {ticket ? (
              <Button
                variant="outline"
                onClick={() => mutation.mutate()}
                disabled={mutation.isPending}
              >
                Regenerate
              </Button>
            ) : null}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
