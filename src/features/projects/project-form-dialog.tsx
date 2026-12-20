"use client";

import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useProjectMutations, useClients, type Project } from "@/features/projects/queries";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Loader2 } from "lucide-react";
import { toast } from "@/components/ui/sonner";

const schema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(140),
  clientId: z.string().min(1, "Please select a client"),
  status: z.enum(["planning", "in-progress", "in-review", "on-hold", "done"]),
  health: z.enum(["on-track", "at-risk", "off-track"]),
  progress: z.number().int().min(0).max(100),
  deadline: z.string().optional(),
  description: z.string().max(2000).optional(),
});
type FormValues = z.infer<typeof schema>;

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  project?: Project | null;
}

export function ProjectFormDialog({ open, onOpenChange, project }: Props) {
  const { create, update } = useProjectMutations();
  const { data: clientsData } = useClients();
  const clients = clientsData?.data ?? [];
  const isEdit = !!project;

  const {
    register, handleSubmit, reset, setValue, watch, formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: "", clientId: "", status: "planning", health: "on-track",
      progress: 0, deadline: "", description: "",
    },
  });

  useEffect(() => {
    if (open) {
      reset({
        name: project?.name ?? "",
        clientId: project?.clientId ?? "",
        status: project?.status ?? "planning",
        health: project?.health ?? "on-track",
        progress: project?.progress ?? 0,
        deadline: project?.deadline ? project.deadline.slice(0, 10) : "",
        description: project?.description ?? "",
      });
    }
  }, [open, project, reset]);

  async function onSubmit(values: FormValues) {
    const payload = {
      name: values.name,
      clientId: values.clientId,
      status: values.status,
      health: values.health,
      progress: values.progress,
      description: values.description || "",
      deadline: values.deadline ? new Date(values.deadline).toISOString() : null,
    };
    try {
      if (isEdit && project) {
        await update.mutateAsync({ id: project.id, ...payload });
        toast.success("Project updated");
      } else {
        await create.mutateAsync(payload);
        toast.success("Project created");
      }
      onOpenChange(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save project");
    }
  }

  const status = watch("status");
  const health = watch("health");

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{isEdit ? "Edit project" : "New project"}</DialogTitle>
          <DialogDescription>
            {isEdit ? "Update project details." : "Create a project for a client."}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="p-name">Project name</Label>
            <Input id="p-name" aria-invalid={!!errors.name} {...register("name")} />
            {errors.name ? <p className="text-xs text-danger" role="alert">{errors.name.message}</p> : null}
          </div>

          <div className="space-y-2">
            <Label htmlFor="p-client">Client</Label>
            <Select value={watch("clientId")} onValueChange={(v) => setValue("clientId", v, { shouldValidate: true })}>
              <SelectTrigger id="p-client" aria-invalid={!!errors.clientId}>
                <SelectValue placeholder="Select a client" />
              </SelectTrigger>
              <SelectContent>
                {clients.map((c) => (
                  <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.clientId ? <p className="text-xs text-danger" role="alert">{errors.clientId.message}</p> : null}
            {clients.length === 0 ? (
              <p className="text-xs text-muted-foreground">No clients yet — projects need a client first.</p>
            ) : null}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label>Status</Label>
              <Select value={status} onValueChange={(v) => setValue("status", v as FormValues["status"])}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {["planning", "in-progress", "in-review", "on-hold", "done"].map((s) => (
                    <SelectItem key={s} value={s} className="capitalize">{s.replace("-", " ")}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Health</Label>
              <Select value={health} onValueChange={(v) => setValue("health", v as FormValues["health"])}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {["on-track", "at-risk", "off-track"].map((h) => (
                    <SelectItem key={h} value={h} className="capitalize">{h.replace("-", " ")}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label htmlFor="p-progress">Progress (%)</Label>
              <Input id="p-progress" type="number" min={0} max={100} {...register("progress", { valueAsNumber: true })} />
              {errors.progress ? <p className="text-xs text-danger" role="alert">{errors.progress.message}</p> : null}
            </div>
            <div className="space-y-2">
              <Label htmlFor="p-deadline">Deadline</Label>
              <Input id="p-deadline" type="date" {...register("deadline")} />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="p-desc">Description</Label>
            <Textarea id="p-desc" rows={3} {...register("description")} />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              {isEdit ? "Save changes" : "Create project"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
