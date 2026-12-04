import { NextResponse } from "next/server";
import { requireAdmin, requireDatabase } from "@/lib/admin-route";
import { reviewSubmission } from "@/lib/store";
import { asCategory, type Category } from "@/lib/types";

export async function POST(request: Request) {
  const denied = requireAdmin(request) || requireDatabase();
  if (denied) return denied;
  const body = (await request.json().catch(() => null)) as {
    id?: number;
    decision?: "approve" | "reject";
    note?: string;
    category?: string;
  } | null;
  const id = Number(body?.id);
  if (!Number.isInteger(id)) return NextResponse.json({ error: "Submission id is required." }, { status: 400 });
  if (body?.decision !== "approve" && body?.decision !== "reject") {
    return NextResponse.json({ error: "Decision must be approve or reject." }, { status: 400 });
  }
  const category = body.category ? asCategory(body.category) : "";
  if (body.category && !category) return NextResponse.json({ error: "Unknown category." }, { status: 400 });
  const result = await reviewSubmission(id, body.decision, body.note?.trim() || null, (category || null) as Category | null);
  if (!result.ok) return NextResponse.json({ error: result.error }, { status: 400 });
  return NextResponse.json(result);
}
