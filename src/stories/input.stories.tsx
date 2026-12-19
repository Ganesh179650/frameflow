import type { Meta, StoryObj } from "@storybook/react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const meta: Meta<typeof Input> = { title: "UI/Input", component: Input, tags: ["autodocs"] };
export default meta;
type Story = StoryObj<typeof Input>;

export const Default: Story = { args: { placeholder: "you@agency.com" } };
export const WithLabel: Story = {
  render: () => (
    <div className="grid w-72 gap-2">
      <Label htmlFor="email">Work email</Label>
      <Input id="email" type="email" placeholder="you@agency.com" />
    </div>
  ),
};
export const Disabled: Story = { args: { disabled: true, placeholder: "Disabled" } };
export const Invalid: Story = {
  args: { "aria-invalid": true, defaultValue: "not-an-email", placeholder: "you@agency.com" },
};
