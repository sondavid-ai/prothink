import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-route";
import { adminStats } from "@/lib/store";

export async function GET(request: Request) {
  const denied = requireAdmin(request);
  if (denied) return denied;
  return NextResponse.json(await adminStats());
}
