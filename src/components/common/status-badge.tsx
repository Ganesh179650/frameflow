import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export type ProjectStatus = "planning" | "in-progress" | "in-review" | "on-hold" | "done";
export type TaskStatus = "todo" | "in-progress" | "review" | "done";
export type ReviewStatus = "open" | "in-progress" | "resolved" | "wont-fix";
export type Severity = "low" | "medium" | "high" | "critical";
export type Health = "on-track" | "at-risk" | "off-track";
export type Priority = "low" | "medium" | "high";

const STATUS_STYLES: Record<string, { variant: "success" | "warning" | "danger" | "info" | "accent" | "secondary" | "muted"; label: string }> = {
  planning: { variant: "info", label: "Planning" },
  "in-progress": { variant: "accent", label: "In Progress" },
  "in-review": { variant: "warning", label: "In Review" },
  "on-hold": { variant: "muted", label: "On Hold" },
  done: { variant: "success", label: "Done" },
  todo: { variant: "muted", label: "To Do" },
  review: { variant: "warning", label: "In Review" },
  open: { variant: "danger", label: "Open" },
  resolved: { variant: "success", label: "Resolved" },
  "wont-fix": { variant: "muted", label: "Won't Fix" },
};

const SEVERITY_STYLES: Record<Severity, { variant: "success" | "warning" | "danger" | "info"; label: string }> = {
  low: { variant: "info", label: "Low" },
  medium: { variant: "warning", label: "Medium" },
  high: { variant: "danger", label: "High" },
  critical: { variant: "danger", label: "Critical" },
};

const HEALTH_STYLES: Record<Health, { variant: "success" | "warning" | "danger"; label: string }> = {
  "on-track": { variant: "success", label: "On Track" },
  "at-risk": { variant: "warning", label: "At Risk" },
  "off-track": { variant: "danger", label: "Off Track" },
};

const PRIORITY_STYLES: Record<Priority, { variant: "muted" | "info" | "danger"; label: string }> = {
  low: { variant: "muted", label: "Low" },
  medium: { variant: "info", label: "Medium" },
  high: { variant: "danger", label: "High" },
};

interface StatusBadgeProps {
  status: string;
  className?: string;
}

export function StatusBadge({ status, className }: StatusBadgeProps) {
  const config = STATUS_STYLES[status] ?? { variant: "muted" as const, label: status };
  return (
    <Badge variant={config.variant} className={cn("capitalize", className)}>
      {config.label}
    </Badge>
  );
}

interface SeverityBadgeProps {
  severity: Severity;
  className?: string;
}

export function SeverityBadge({ severity, className }: SeverityBadgeProps) {
  const config = SEVERITY_STYLES[severity];
  return (
    <Badge variant={config.variant} className={className}>
      {config.label}
    </Badge>
  );
}

interface HealthBadgeProps {
  health: Health;
  className?: string;
}

export function HealthBadge({ health, className }: HealthBadgeProps) {
  const config = HEALTH_STYLES[health];
  return (
    <Badge variant={config.variant} className={className}>
      {config.label}
    </Badge>
  );
}

interface PriorityBadgeProps {
  priority: Priority;
  className?: string;
}

export function PriorityBadge({ priority, className }: PriorityBadgeProps) {
  const config = PRIORITY_STYLES[priority];
  return (
    <Badge variant={config.variant} className={className}>
      {config.label}
    </Badge>
  );
}
