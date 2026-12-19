import type { Metadata } from "next";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import { StatusBadge, SeverityBadge } from "@/components/common/status-badge";
import { EmptyState } from "@/components/common/empty-state";
import { PageHeader } from "@/components/common/page-header";
import { Inbox } from "lucide-react";

export const metadata: Metadata = { title: "Design System" };

const COLOR_TOKENS = [
  ["background", "Page background"],
  ["surface", "Card / raised surface"],
  ["surface-raised", "Raised surface"],
  ["border", "Default border"],
  ["muted", "Muted fill"],
  ["muted-foreground", "Secondary text"],
  ["foreground", "Primary text"],
  ["accent", "Accent (vivid)"],
  ["accent-soft", "Accent tint"],
  ["primary", "Primary button"],
  ["success", "Success / on-track"],
  ["warning", "Warning / at-risk"],
  ["danger", "Danger / critical"],
  ["info", "Info"],
] as const;

function Swatch({ token, label }: { token: string; label: string }) {
  const bg =
    token === "foreground" || token === "muted-foreground"
      ? `hsl(var(--${token}))`
      : token.endsWith("-soft") || token === "muted"
        ? `hsl(var(--${token}))`
        : `hsl(var(--${token}))`;
  return (
    <div className="flex items-center gap-3">
      <div
        className="h-10 w-10 shrink-0 rounded-lg border border-border/60"
        style={{ background: bg }}
        aria-hidden="true"
      />
      <div className="min-w-0">
        <p className="font-mono text-xs font-semibold">{token}</p>
        <p className="truncate text-xs text-muted-foreground">{label}</p>
      </div>
    </div>
  );
}

export default function DesignSystemPage() {
  return (
    <div className="mx-auto max-w-6xl space-y-10 pb-16">
      <PageHeader
        title="Frameflow Design System"
        description="The token and component reference for this project. Toggle the theme in the top bar to compare dark and light."
      />

      {/* Color tokens */}
      <section aria-labelledby="colors">
        <h2 id="colors" className="text-xl font-semibold">Color tokens</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          CSS variables defined in <code className="font-mono text-xs">globals.css</code> for both themes.
        </p>
        <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {COLOR_TOKENS.map(([token, label]) => (
            <Swatch key={token} token={token} label={label} />
          ))}
        </div>
      </section>

      {/* Typography */}
      <section aria-labelledby="type">
        <h2 id="type" className="text-xl font-semibold">Typography</h2>
        <Card className="mt-4">
          <CardContent className="space-y-4 p-6">
            <div>
              <p className="font-mono text-xs text-muted-foreground">font-sans · Inter</p>
              <p className="text-3xl font-bold tracking-tight">The quick brown fox</p>
              <p className="mt-1 text-lg font-semibold">SemiBold heading</p>
              <p className="text-base">Regular body text for interfaces and long-form content.</p>
              <p className="text-sm text-muted-foreground">Small muted helper text.</p>
            </div>
            <Separator />
            <div>
              <p className="font-mono text-xs text-muted-foreground">font-mono · JetBrains Mono</p>
              <p className="font-mono text-lg">GET /api/projects?page=2&amp;limit=20</p>
              <p className="font-mono text-sm text-muted-foreground">status: in-progress · health: at-risk</p>
            </div>
          </CardContent>
        </Card>
      </section>

      {/* Buttons */}
      <section aria-labelledby="buttons">
        <h2 id="buttons" className="text-xl font-semibold">Buttons</h2>
        <Card className="mt-4">
          <CardContent className="flex flex-wrap items-center gap-3 p-6">
            <Button>Default</Button>
            <Button variant="accent">Accent</Button>
            <Button variant="secondary">Secondary</Button>
            <Button variant="outline">Outline</Button>
            <Button variant="ghost">Ghost</Button>
            <Button variant="link">Link</Button>
            <Button variant="destructive">Destructive</Button>
            <Button size="sm">Small</Button>
            <Button size="lg">Large</Button>
            <Button disabled>Disabled</Button>
          </CardContent>
        </Card>
      </section>

      {/* Badges & status */}
      <section aria-labelledby="badges">
        <h2 id="badges" className="text-xl font-semibold">Badges & status</h2>
        <Card className="mt-4">
          <CardContent className="space-y-4 p-6">
            <div className="flex flex-wrap gap-2">
              <Badge>Default</Badge>
              <Badge variant="accent">Accent</Badge>
              <Badge variant="secondary">Secondary</Badge>
              <Badge variant="outline">Outline</Badge>
              <Badge variant="success">Success</Badge>
              <Badge variant="warning">Warning</Badge>
              <Badge variant="danger">Danger</Badge>
              <Badge variant="info">Info</Badge>
              <Badge variant="muted">Muted</Badge>
            </div>
            <div className="flex flex-wrap gap-2">
              <StatusBadge status="in-progress" />
              <StatusBadge status="done" />
              <SeverityBadge severity="critical" />
              <SeverityBadge severity="low" />
            </div>
          </CardContent>
        </Card>
      </section>

      {/* Forms */}
      <section aria-labelledby="forms">
        <h2 id="forms" className="text-xl font-semibold">Form controls</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Input</CardTitle>
              <CardDescription>With label and helper/error text</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="ds-name">Project name</Label>
                <Input id="ds-name" placeholder="Northwind rebuild" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="ds-email">Email</Label>
                <Input id="ds-email" type="email" aria-invalid="true" defaultValue="bad" />
                <p className="text-xs text-danger">Enter a valid email address.</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Progress</CardTitle>
              <CardDescription>Radix progress with accent indicator</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <div className="mb-1 flex justify-between text-xs text-muted-foreground">
                  <span>Milestones</span>
                  <span>7 / 11</span>
                </div>
                <Progress value={64} />
              </div>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* Surfaces */}
      <section aria-labelledby="surfaces">
        <h2 id="surfaces" className="text-xl font-semibold">Surfaces & elevation</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          <Card><CardContent className="p-6 text-sm">Standard card — glass surface, subtle border.</CardContent></Card>
          <div className="glass-card rounded-xl p-6 text-sm">Glass card — blurred translucent surface.</div>
          <div className="rounded-xl border border-border-strong bg-surface-raised p-6 text-sm shadow-pop">Elevated — strongest shadow for popovers.</div>
        </div>
      </section>

      {/* States */}
      <section aria-labelledby="states">
        <h2 id="states" className="text-xl font-semibold">Loading, empty & skeleton</h2>
        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          <Card>
            <CardContent className="space-y-3 p-6">
              <Skeleton className="h-4 w-1/2" />
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-24 w-full" />
            </CardContent>
          </Card>
          <EmptyState
            title="Nothing here yet"
            description="Every data view has a designed empty state with a call to action."
            actionLabel="Create item"
            icon={<Inbox className="h-6 w-6" />}
          />
        </div>
      </section>

      <p className="text-center text-sm text-muted-foreground">
        Component stories also live in Storybook — run <code className="font-mono">npm run storybook</code>.
      </p>
      <div className="text-center">
        <Button variant="outline" asChild>
          <Link href="/">← Back to home</Link>
        </Button>
      </div>
    </div>
  );
}
