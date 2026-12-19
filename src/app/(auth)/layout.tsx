import Link from "next/link";
import { Workflow } from "lucide-react";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      {/* Brand panel */}
      <div className="relative hidden flex-col justify-between overflow-hidden border-r border-border/60 bg-surface/40 p-12 lg:flex">
        <div className="grid-pattern absolute inset-0 opacity-50" />
        <Link href="/" className="relative flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-accent text-accent-foreground">
            <Workflow className="h-5 w-5" />
          </div>
          <span className="text-xl font-bold tracking-tight">
            Frame<span className="text-accent">flow</span>
          </span>
        </Link>
        <div className="relative space-y-4">
          <blockquote className="max-w-md text-lg font-medium leading-relaxed">
            “Frameflow kept our client projects, design feedback and developer tasks in one place —
            and the AI assistant answers questions using our actual delivery data.”
          </blockquote>
          <p className="text-sm text-muted-foreground">Delivery lead, digital agency</p>
        </div>
        <p className="relative text-xs text-muted-foreground">© {new Date().getFullYear()} Frameflow</p>
      </div>

      {/* Form panel */}
      <div className="flex flex-col items-center justify-center p-6 sm:p-10">
        <Link href="/" className="mb-8 flex items-center gap-2.5 lg:hidden">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent text-accent-foreground">
            <Workflow className="h-4 w-4" />
          </div>
          <span className="text-lg font-bold">
            Frame<span className="text-accent">flow</span>
          </span>
        </Link>
        <div className="w-full max-w-sm">{children}</div>
      </div>
    </div>
  );
}
