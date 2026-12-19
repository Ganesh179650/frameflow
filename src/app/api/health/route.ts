import { NextResponse } from "next/server";
import connectDB from "@/lib/db";
import mongoose from "mongoose";

export const runtime = "nodejs";

export async function GET() {
  const checks: Record<string, "ok" | "fail"> = {};
  try {
    await connectDB();
    checks.database = mongoose.connection.readyState === 1 ? "ok" : "fail";
  } catch {
    checks.database = "fail";
  }
  const healthy = Object.values(checks).every((v) => v === "ok");
  return NextResponse.json(
    { status: healthy ? "ok" : "degraded", checks, timestamp: new Date().toISOString() },
    { status: healthy ? 200 : 503 },
  );
}
