import type { Meta, StoryObj } from "@storybook/react";
import { SeverityBadge, StatusBadge, HealthBadge } from "@/components/common/status-badge";

const meta: Meta = { title: "Common/StatusBadges", tags: ["autodocs"] };
export default meta;
type Story = StoryObj;

export const TaskStatuses: Story = {
  render: () => (
    <div className="flex flex-wrap gap-2">
      <StatusBadge status="todo" />
      <StatusBadge status="in-progress" />
      <StatusBadge status="review" />
      <StatusBadge status="done" />
    </div>
  ),
};

export const ProjectStatuses: Story = {
  render: () => (
    <div className="flex flex-wrap gap-2">
      <StatusBadge status="planning" />
      <StatusBadge status="in-progress" />
      <StatusBadge status="in-review" />
      <StatusBadge status="on-hold" />
      <StatusBadge status="done" />
    </div>
  ),
};

export const Severities: Story = {
  render: () => (
    <div className="flex flex-wrap gap-2">
      <SeverityBadge severity="low" />
      <SeverityBadge severity="medium" />
      <SeverityBadge severity="high" />
      <SeverityBadge severity="critical" />
    </div>
  ),
};

export const Health: Story = {
  render: () => (
    <div className="flex flex-wrap gap-2">
      <HealthBadge health="on-track" />
      <HealthBadge health="at-risk" />
      <HealthBadge health="off-track" />
    </div>
  ),
};
