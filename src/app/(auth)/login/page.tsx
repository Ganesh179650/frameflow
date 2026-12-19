import type { Metadata } from "next";
import Link from "next/link";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata: Metadata = { title: "Log in" };

export default function LoginPage() {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-2xl">Welcome back</CardTitle>
        <CardDescription>Log in to your Frameflow workspace.</CardDescription>
      </CardHeader>
      <CardContent className="text-sm text-muted-foreground">
        Login form arrives in Phase 2.{" "}
        <Link href="/register" className="text-accent hover:underline">
          Create an account
        </Link>
      </CardContent>
    </Card>
  );
}
