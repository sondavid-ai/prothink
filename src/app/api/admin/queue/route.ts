import { NextResponse } from "next/server";
import { requireAdmin, requireDatabase } from "@/lib/admin-route";
import { listQueue } from "@/lib/store";

export async function GET(request: Request) {
  const denied = requireAdmin(request) || requireDatabase();
  if (denied) return denied;
  const queue = await listQueue();
  return NextResponse.json({ queue });
}
