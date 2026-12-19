"use client";

import { Toaster as SonnerToaster, toast } from "sonner";
import { useTheme } from "next-themes";
import { useEffect, useState } from "react";

function Toaster() {
  const { theme } = useTheme();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  return (
    <SonnerToaster
      theme={mounted ? (theme === "light" ? "light" : "dark") : "dark"}
      position="bottom-right"
      toastOptions={{
        style: {
          background: "hsl(var(--popover))",
          color: "hsl(var(--popover-foreground))",
          border: "1px solid hsl(var(--border))",
        },
      }}
    />
  );
}

export { Toaster, toast };
