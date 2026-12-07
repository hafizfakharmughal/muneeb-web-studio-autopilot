import { NextResponse } from "next/server";
import { env } from "@/lib/env";

export async function GET() {
  return NextResponse.json({ ok: true, dryRun: env.dryRun, dailyCap: env.dailyCap });
}
