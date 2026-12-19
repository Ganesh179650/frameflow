import type { Meta, StoryObj } from "@storybook/react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

const meta: Meta<typeof Card> = { title: "UI/Card", component: Card, tags: ["autodocs"] };
export default meta;
type Story = StoryObj<typeof Card>;

export const Default: Story = {
  render: () => (
    <Card className="w-80">
      <CardHeader>
        <CardTitle>Project health</CardTitle>
        <CardDescription>Northwind e-commerce rebuild</CardDescription>
      </CardHeader>
      <CardContent>
        <p className="font-mono text-3xl font-bold text-success">On track</p>
        <p className="mt-1 text-sm text-muted-foreground">8 of 11 milestones complete</p>
      </CardContent>
    </Card>
  ),
};
