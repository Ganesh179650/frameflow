"use client";

import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useTaskMutations, type Task } from "@/features/tasks/queries";
import { useProjects } from "@/features/projects/queries";
import { useMe } from "@/features/tasks/queries";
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
  title: z.string().trim().min(2, "Title must be at least 2 characters").max(200),
  projectId: z.string().min(1, "Please select a project"),
  status: z.enum(["todo", "in-progress", "review", "done"]),
  priority: z.enum(["low", "medium", "high"]),
  assigneeId: z.string().optional(),
  dueDate: z.string().optional(),
  description: z.string().max(4000).optional(),
});
type FormValues = z.infer<typeof schema>;

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  task?: Task | null;
  defaultProjectId?: string;
}

export function TaskFormDialog({ open, onOpenChange, task, defaultProjectId }: Props) {
  const { create, update } = useTaskMutations();
  const { data: projectsData } = useProjects({ limit: 100 });
  const { data: meData } = useMe();
  const projects = projectsData?.data ?? [];
  const members = meData?.members ?? [];
  const isEdit = !!task;

  const {
    register, handleSubmit, reset, setValue, watch, formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      title: "", projectId: defaultProjectId ?? "", status: "todo",
      priority: "medium", assigneeId: "", dueDate: "", description: "",
    },
  });

  useEffect(() => {
    if (open) {
      reset({
        title: task?.title ?? "",
        projectId: task?.projectId ?? defaultProjectId ?? "",
        status: task?.status ?? "todo",
        priority: task?.priority ?? "medium",
        assigneeId: task?.assigneeId ?? "",
        dueDate: task?.dueDate ? task.dueDate.slice(0, 10) : "",
        description: task?.description ?? "",
      });
    }
  }, [open, task, defaultProjectId, reset]);

  async function onSubmit(values: FormValues) {
    const payload = {
      title: values.title,
      projectId: values.projectId,
      status: values.status,
      priority: values.priority,
      assigneeId: values.assigneeId || null,
      dueDate: values.dueDate ? new Date(values.dueDate).toISOString() : null,
      description: values.description || "",
    };
    try {
      if (isEdit && task) {
        await update.mutateAsync({ id: task.id, ...payload });
        toast.success("Task updated");
      } else {
        await create.mutateAsync(payload);
        toast.success("Task created");
      }
      onOpenChange(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save task");
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{isEdit ? "Edit task" : "New task"}</DialogTitle>
          <DialogDescription>{isEdit ? "Update task details." : "Create a task for a project."}</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="t-title">Title</Label>
            <Input id="t-title" aria-invalid={!!errors.title} {...register("title")} />
            {errors.title ? <p className="text-xs text-danger" role="alert">{errors.title.message}</p> : null}
          </div>

          <div className="space-y-2">
            <Label htmlFor="t-project">Project</Label>
            <Select value={watch("projectId")} onValueChange={(v) => setValue("projectId", v, { shouldValidate: true })}>
              <SelectTrigger id="t-project" aria-invalid={!!errors.projectId}><SelectValue placeholder="Select a project" /></SelectTrigger>
              <SelectContent>
                {projects.map((p) => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}
              </SelectContent>
            </Select>
            {errors.projectId ? <p className="text-xs text-danger" role="alert">{errors.projectId.message}</p> : null}
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="space-y-2">
              <Label>Status</Label>
              <Select value={watch("status")} onValueChange={(v) => setValue("status", v as FormValues["status"])}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {(["todo", "in-progress", "review", "done"] as const).map((s) => (
                    <SelectItem key={s} value={s} className="capitalize">{s.replace("-", " ")}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Priority</Label>
              <Select value={watch("priority")} onValueChange={(v) => setValue("priority", v as FormValues["priority"])}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {(["low", "medium", "high"] as const).map((p) => (
                    <SelectItem key={p} value={p} className="capitalize">{p}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="t-due">Due date</Label>
              <Input id="t-due" type="date" {...register("dueDate")} />
            </div>
          </div>

          <div className="space-y-2">
            <Label>Assignee</Label>
            <Select value={watch("assigneeId") || "unassigned"} onValueChange={(v) => setValue("assigneeId", v === "unassigned" ? "" : v)}>
              <SelectTrigger><SelectValue placeholder="Unassigned" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="unassigned">Unassigned</SelectItem>
                {members.map((m) => <SelectItem key={m.id} value={m.id}>{m.name}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="t-desc">Description</Label>
            <Textarea id="t-desc" rows={3} {...register("description")} />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              {isEdit ? "Save changes" : "Create task"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
