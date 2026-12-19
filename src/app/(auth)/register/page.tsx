import type { Metadata } from "next";
import Link from "next/link";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata: Metadata = { title: "Create account" };

export default function RegisterPage() {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-2xl">Create your workspace</CardTitle>
        <CardDescription>Start managing projects and UI reviews with Frameflow.</CardDescription>
      </CardHeader>
      <CardContent className="text-sm text-muted-foreground">
        Registration form arrives in Phase 2.{" "}
        <Link href="/login" className="text-accent hover:underline">
          Already have an account? Log in
        </Link>
      </CardContent>
    </Card>
  );
}
