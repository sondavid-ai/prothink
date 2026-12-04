import { NextResponse } from "next/server";
import { requireAdmin, requireDatabase } from "@/lib/admin-route";
import { listSearches } from "@/lib/store";

export async function GET(request: Request) {
  const denied = requireAdmin(request) || requireDatabase();
  if (denied) return denied;
  return NextResponse.json({ searches: await listSearches() });
}
