import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { StatusBadge, SeverityBadge, HealthBadge } from "@/components/common/status-badge";
import { EmptyState } from "@/components/common/empty-state";
import { PageHeader } from "@/components/common/page-header";

describe("StatusBadge", () => {
  it("renders known statuses with labels", () => {
    render(<StatusBadge status="in-progress" />);
    expect(screen.getByText("In Progress")).toBeInTheDocument();
  });

  it("falls back gracefully for unknown status", () => {
    render(<StatusBadge status="archived" />);
    expect(screen.getByText("archived")).toBeInTheDocument();
  });
});

describe("SeverityBadge", () => {
  it("renders severity labels", () => {
    render(<SeverityBadge severity="critical" />);
    expect(screen.getByText("Critical")).toBeInTheDocument();
  });
});

describe("HealthBadge", () => {
  it("renders health labels", () => {
    render(<HealthBadge health="off-track" />);
    expect(screen.getByText("Off Track")).toBeInTheDocument();
  });
});

describe("EmptyState", () => {
  it("renders title, description and CTA", () => {
    render(
      <EmptyState title="Nothing here" description="Create one" actionLabel="Create" onAction={() => {}} />,
    );
    expect(screen.getByText("Nothing here")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Create" })).toBeInTheDocument();
  });
});

describe("PageHeader", () => {
  it("renders title, description and actions", () => {
    render(<PageHeader title="Tasks" description="All tasks" actions={<button>New</button>} />);
    expect(screen.getByRole("heading", { name: "Tasks" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "New" })).toBeInTheDocument();
  });
});
