import type { Meta, StoryObj } from "@storybook/react";
import { EmptyState } from "@/components/common/empty-state";
import { CheckSquare } from "lucide-react";

const meta: Meta<typeof EmptyState> = { title: "Common/EmptyState", component: EmptyState, tags: ["autodocs"] };
export default meta;
type Story = StoryObj<typeof EmptyState>;

export const Default: Story = {
  args: {
    title: "No tasks yet",
    description: "Create your first task to start tracking delivery for this project.",
    actionLabel: "New task",
    icon: <CheckSquare className="h-6 w-6" />,
  },
};
