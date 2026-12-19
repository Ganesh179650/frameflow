"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { apiFetch } from "@/lib/api-client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

const registerSchema = z
  .object({
    name: z.string().trim().min(2, "Name must be at least 2 characters").max(80),
    email: z.string().trim().toLowerCase().email("Enter a valid email address"),
    organizationName: z.string().trim().min(2, "Organisation name is required").max(80),
    password: z
      .string()
      .min(8, "Password must be at least 8 characters")
      .max(128)
      .regex(/[a-zA-Z]/, "Must contain a letter")
      .regex(/[0-9]/, "Must contain a number"),
    confirmPassword: z.string(),
  })
  .refine((v) => v.password === v.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });
type RegisterForm = z.infer<typeof registerSchema>;

function passwordStrength(pw: string): { score: number; label: string; color: string } {
  let score = 0;
  if (pw.length >= 8) score++;
  if (pw.length >= 12) score++;
  if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) score++;
  if (/\d/.test(pw)) score++;
  if (/[^a-zA-Z0-9]/.test(pw)) score++;
  if (score <= 2) return { score, label: "Weak", color: "bg-danger" };
  if (score <= 3) return { score, label: "Fair", color: "bg-warning" };
  return { score, label: "Strong", color: "bg-success" };
}

export default function RegisterPage() {
  const router = useRouter();
  const [serverError, setServerError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<RegisterForm>({ resolver: zodResolver(registerSchema) });

  const password = watch("password", "");
  const strength = password ? passwordStrength(password) : null;

  async function onSubmit(values: RegisterForm) {
    setServerError(null);
    const { confirmPassword, ...payload } = values;
    void confirmPassword;
    try {
      await apiFetch("/api/auth/register", { method: "POST", body: JSON.stringify(payload) });
      router.push("/dashboard");
      router.refresh();
    } catch (err) {
      setServerError(err instanceof Error ? err.message : "Registration failed. Please try again.");
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-2xl">Create your workspace</CardTitle>
        <CardDescription>Start managing projects and UI reviews with Frameflow.</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          <div className="space-y-2">
            <Label htmlFor="org">Organisation name</Label>
            <Input id="org" autoComplete="organization" aria-invalid={!!errors.organizationName}
              {...register("organizationName")} />
            {errors.organizationName ? (
              <p className="text-xs text-danger" role="alert">{errors.organizationName.message}</p>
            ) : null}
          </div>
          <div className="space-y-2">
            <Label htmlFor="name">Your name</Label>
            <Input id="name" autoComplete="name" aria-invalid={!!errors.name} {...register("name")} />
            {errors.name ? (
              <p className="text-xs text-danger" role="alert">{errors.name.message}</p>
            ) : null}
          </div>
          <div className="space-y-2">
            <Label htmlFor="reg-email">Work email</Label>
            <Input id="reg-email" type="email" autoComplete="email" aria-invalid={!!errors.email}
              {...register("email")} />
            {errors.email ? (
              <p className="text-xs text-danger" role="alert">{errors.email.message}</p>
            ) : null}
          </div>
          <div className="space-y-2">
            <Label htmlFor="reg-password">Password</Label>
            <Input id="reg-password" type="password" autoComplete="new-password"
              aria-invalid={!!errors.password} aria-describedby="pw-hint" {...register("password")} />
            {strength ? (
              <div className="flex items-center gap-2" aria-live="polite">
                <div className="flex h-1.5 flex-1 gap-1" aria-hidden="true">
                  {[0, 1, 2, 3, 4].map((i) => (
                    <span key={i} className={cn("h-full flex-1 rounded-full", i < strength.score ? strength.color : "bg-muted")} />
                  ))}
                </div>
                <span className="text-xs text-muted-foreground">{strength.label}</span>
              </div>
            ) : null}
            <p id="pw-hint" className="text-xs text-muted-foreground">
              At least 8 characters with a letter and a number.
            </p>
            {errors.password ? (
              <p className="text-xs text-danger" role="alert">{errors.password.message}</p>
            ) : null}
          </div>
          <div className="space-y-2">
            <Label htmlFor="confirm">Confirm password</Label>
            <Input id="confirm" type="password" autoComplete="new-password" aria-invalid={!!errors.confirmPassword}
              {...register("confirmPassword")} />
            {errors.confirmPassword ? (
              <p className="text-xs text-danger" role="alert">{errors.confirmPassword.message}</p>
            ) : null}
          </div>

          {serverError ? (
            <p className="rounded-md bg-danger-soft px-3 py-2 text-sm text-danger" role="alert">{serverError}</p>
          ) : null}

          <Button type="submit" className="w-full" disabled={isSubmitting}>
            {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            Create workspace
          </Button>
        </form>
        <p className="mt-6 text-center text-sm text-muted-foreground">
          Already have an account?{" "}
          <Link href="/login" className="font-medium text-accent hover:underline">Log in</Link>
        </p>
      </CardContent>
    </Card>
  );
}
