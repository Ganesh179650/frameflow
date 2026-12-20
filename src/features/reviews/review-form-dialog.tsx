"use client";

import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useReviewMutations } from "@/features/reviews/queries";
import { useProjects } from "@/features/projects/queries";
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
  projectId: z.string().min(1, "Please select a project"),
  component: z.string().trim().min(1, "Component or page is required").max(160),
  description: z.string().trim().min(5, "Description is required").max(4000),
  severity: z.enum(["low", "medium", "high", "critical"]),
  screenshotUrl: z.string().trim().url("Enter a valid URL").optional().or(z.literal("")),
});
type FormValues = z.infer<typeof schema>;

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultProjectId?: string;
}

export function ReviewFormDialog({ open, onOpenChange, defaultProjectId }: Props) {
  const { create } = useReviewMutations();
  const { data: projectsData } = useProjects({ limit: 100 });
  const projects = projectsData?.data ?? [];

  const {
    register, handleSubmit, reset, setValue, watch, formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      projectId: defaultProjectId ?? "", component: "", description: "",
      severity: "medium", screenshotUrl: "",
    },
  });

  useEffect(() => {
    if (open) {
      reset({
        projectId: defaultProjectId ?? "", component: "", description: "",
        severity: "medium", screenshotUrl: "",
      });
    }
  }, [open, defaultProjectId, reset]);

  async function onSubmit(values: FormValues) {
    try {
      await create.mutateAsync({
        projectId: values.projectId,
        component: values.component,
        description: values.description,
        severity: values.severity,
        screenshotUrl: values.screenshotUrl || "",
      });
      toast.success("Review item logged");
      onOpenChange(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not create review item");
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Log UI review</DialogTitle>
          <DialogDescription>Record design or QA feedback on a project.</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="r-project">Project</Label>
            <Select value={watch("projectId")} onValueChange={(v) => setValue("projectId", v, { shouldValidate: true })}>
              <SelectTrigger id="r-project" aria-invalid={!!errors.projectId}><SelectValue placeholder="Select a project" /></SelectTrigger>
              <SelectContent>
                {projects.map((p) => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}
              </SelectContent>
            </Select>
            {errors.projectId ? <p className="text-xs text-danger" role="alert">{errors.projectId.message}</p> : null}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label htmlFor="r-component">Component / page</Label>
              <Input id="r-component" placeholder="CheckoutForm" aria-invalid={!!errors.component} {...register("component")} />
              {errors.component ? <p className="text-xs text-danger" role="alert">{errors.component.message}</p> : null}
            </div>
            <div className="space-y-2">
              <Label>Severity</Label>
              <Select value={watch("severity")} onValueChange={(v) => setValue("severity", v as FormValues["severity"])}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {(["low", "medium", "high", "critical"] as const).map((s) => (
                    <SelectItem key={s} value={s} className="capitalize">{s}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="r-desc">Feedback</Label>
            <Textarea id="r-desc" rows={4} placeholder="Describe the issue, where it appears, and expected behaviour…" aria-invalid={!!errors.description} {...register("description")} />
            {errors.description ? <p className="text-xs text-danger" role="alert">{errors.description.message}</p> : null}
          </div>

          <div className="space-y-2">
            <Label htmlFor="r-shot">Screenshot URL (optional)</Label>
            <Input id="r-shot" type="url" placeholder="https://…" aria-invalid={!!errors.screenshotUrl} {...register("screenshotUrl")} />
            {errors.screenshotUrl ? <p className="text-xs text-danger" role="alert">{errors.screenshotUrl.message}</p> : null}
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              Log review
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
