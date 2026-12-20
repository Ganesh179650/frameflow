"use client";

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useQueryClient } from "@tanstack/react-query";
import { useMe } from "@/features/tasks/queries";
import { PageHeader } from "@/components/common/page-header";
import { ThemeToggle } from "@/components/common/theme-toggle";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { UserAvatar } from "@/components/ui/avatar";
import { apiFetch } from "@/lib/api-client";
import { toast } from "@/components/ui/sonner";
import { Loader2, Copy, Check, Users } from "lucide-react";

const profileSchema = z.object({ name: z.string().trim().min(2, "Name must be at least 2 characters").max(80) });
const passwordSchema = z.object({
  currentPassword: z.string().min(1, "Current password is required"),
  newPassword: z.string().min(8, "At least 8 characters").regex(/[a-zA-Z]/, "Must contain a letter").regex(/[0-9]/, "Must contain a number"),
  confirmPassword: z.string(),
}).refine((v) => v.newPassword === v.confirmPassword, { message: "Passwords do not match", path: ["confirmPassword"] });

export default function SettingsPageClient() {
  const qc = useQueryClient();
  const { data: me, isLoading } = useMe();
  const [inviteCode, setInviteCode] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const isAdmin = me?.user.role === "admin";

  const profileForm = useForm<z.infer<typeof profileSchema>>({
    resolver: zodResolver(profileSchema),
    defaultValues: { name: "" },
  });
  const pwForm = useForm<z.infer<typeof passwordSchema>>({ resolver: zodResolver(passwordSchema) });

  useEffect(() => {
    if (me?.user.name) profileForm.reset({ name: me.user.name });
  }, [me, profileForm]);

  useEffect(() => {
    if (isAdmin && me?.user.organization?.inviteCode) setInviteCode(me.user.organization.inviteCode);
  }, [isAdmin, me]);

  async function saveProfile(values: z.infer<typeof profileSchema>) {
    try {
      await apiFetch("/api/auth/me", { method: "PATCH", body: JSON.stringify(values) });
      await qc.invalidateQueries({ queryKey: ["me"] });
      toast.success("Profile updated");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Update failed");
    }
  }

  async function changePassword(values: z.infer<typeof passwordSchema>) {
    try {
      await apiFetch("/api/auth/me", {
        method: "PATCH",
        body: JSON.stringify({ currentPassword: values.currentPassword, newPassword: values.newPassword }),
      });
      pwForm.reset();
      toast.success("Password changed");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Password change failed");
    }
  }

  async function copyInvite() {
    if (!inviteCode) return;
    await navigator.clipboard.writeText(inviteCode).catch(() => undefined);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  if (isLoading) {
    return <div className="space-y-6"><Skeleton className="h-8 w-48" />{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-40 w-full" />)}</div>;
  }
  if (!me) return null;

  return (
    <div className="space-y-6">
      <PageHeader title="Settings" description="Profile, appearance and organisation" />

      <div className="grid gap-4 lg:grid-cols-2">
        {/* Profile */}
        <Card>
          <CardHeader>
            <CardTitle>Profile</CardTitle>
            <CardDescription>Your account details</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center gap-3">
              <UserAvatar name={me.user.name} className="h-12 w-12" />
              <div>
                <p className="font-semibold">{me.user.name}</p>
                <p className="text-sm text-muted-foreground">{me.user.email}</p>
                <Badge variant={me.user.role === "admin" ? "accent" : "secondary"} className="mt-1 capitalize">{me.user.role}</Badge>
              </div>
            </div>
            <Separator />
            <form onSubmit={profileForm.handleSubmit(saveProfile)} className="space-y-3">
              <div className="space-y-2">
                <Label htmlFor="set-name">Display name</Label>
                <Input id="set-name" aria-invalid={!!profileForm.formState.errors.name} {...profileForm.register("name")} />
                {profileForm.formState.errors.name ? (
                  <p className="text-xs text-danger" role="alert">{profileForm.formState.errors.name.message}</p>
                ) : null}
              </div>
              <Button type="submit" size="sm" disabled={profileForm.formState.isSubmitting}>
                {profileForm.formState.isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                Save profile
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Appearance */}
        <Card>
          <CardHeader>
            <CardTitle>Appearance</CardTitle>
            <CardDescription>Theme applies across the dashboard</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium">Theme</p>
                <p className="text-xs text-muted-foreground">Dark navy or light mode</p>
              </div>
              <ThemeToggle />
            </div>
          </CardContent>
        </Card>

        {/* Password */}
        <Card>
          <CardHeader>
            <CardTitle>Change password</CardTitle>
            <CardDescription>Use at least 8 characters with a letter and a number</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={pwForm.handleSubmit(changePassword)} className="space-y-3">
              <div className="space-y-2">
                <Label htmlFor="cur-pw">Current password</Label>
                <Input id="cur-pw" type="password" autoComplete="current-password" {...pwForm.register("currentPassword")} />
                {pwForm.formState.errors.currentPassword ? (
                  <p className="text-xs text-danger" role="alert">{pwForm.formState.errors.currentPassword.message}</p>
                ) : null}
              </div>
              <div className="space-y-2">
                <Label htmlFor="new-pw">New password</Label>
                <Input id="new-pw" type="password" autoComplete="new-password" {...pwForm.register("newPassword")} />
                {pwForm.formState.errors.newPassword ? (
                  <p className="text-xs text-danger" role="alert">{pwForm.formState.errors.newPassword.message}</p>
                ) : null}
              </div>
              <div className="space-y-2">
                <Label htmlFor="conf-pw">Confirm new password</Label>
                <Input id="conf-pw" type="password" autoComplete="new-password" {...pwForm.register("confirmPassword")} />
                {pwForm.formState.errors.confirmPassword ? (
                  <p className="text-xs text-danger" role="alert">{pwForm.formState.errors.confirmPassword.message}</p>
                ) : null}
              </div>
              <Button type="submit" size="sm" disabled={pwForm.formState.isSubmitting}>
                {pwForm.formState.isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                Change password
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Organisation / members */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><Users className="h-4 w-4" /> Organisation</CardTitle>
            <CardDescription>{me.user.organization?.name ?? "—"}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {isAdmin ? (
              <div className="space-y-2">
                <Label>Invite code</Label>
                <div className="flex items-center gap-2">
                  <code className="flex-1 rounded-md border border-border bg-muted/50 px-3 py-2 font-mono text-sm">
                    {inviteCode ?? "…"}
                  </code>
                  <Button variant="outline" size="icon" onClick={copyInvite} aria-label="Copy invite code">
                    {copied ? <Check className="h-4 w-4 text-success" /> : <Copy className="h-4 w-4" />}
                  </Button>
                </div>
                <p className="text-xs text-muted-foreground">
                  Share this code with teammates — they join via Settings → join organisation.
                </p>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">Only admins can view the invite code.</p>
            )}
            <Separator />
            <div>
              <p className="mb-2 text-sm font-medium">Members ({me.members.length})</p>
              <ul className="space-y-2">
                {me.members.map((m) => (
                  <li key={m.id} className="flex items-center gap-3">
                    <UserAvatar name={m.name} className="h-8 w-8" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{m.name}</p>
                      <p className="truncate text-xs text-muted-foreground">{m.email}</p>
                    </div>
                    <Badge variant={m.role === "admin" ? "accent" : "secondary"} className="capitalize">{m.role}</Badge>
                  </li>
                ))}
              </ul>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
