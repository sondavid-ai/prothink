import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-route";
import { emailProblem, normalizeEmail } from "@/lib/email-guard";
import { renderDigest, sendBroadcast, sendTestDigest } from "@/lib/resend-mail";

export async function GET(request: Request) {
  const denied = requireAdmin(request);
  if (denied) return denied;
  const { digest, html, catalogSource } = await renderDigest("broadcast");
  return NextResponse.json({ catalogSource, digest, html });
}

export async function POST(request: Request) {
  const denied = requireAdmin(request);
  if (denied) return denied;
  const body = (await request.json().catch(() => null)) as { mode?: string; to?: string } | null;
  if (body?.mode === "test") {
    const to = normalizeEmail(String(body.to || ""));
    const problem = emailProblem(to);
    if (problem) return NextResponse.json({ error: problem }, { status: 400 });
    const result = await sendTestDigest(to);
    if (result.error) return NextResponse.json({ error: result.error }, { status: 503 });
    return NextResponse.json({ ok: true, id: result.id, mode: "test" });
  }
  if (body?.mode === "broadcast") {
    const result = await sendBroadcast();
    if (result.error) return NextResponse.json({ error: result.error }, { status: 503 });
    return NextResponse.json({ ok: true, id: result.id, mode: "broadcast" });
  }
  return NextResponse.json({ error: "mode must be test or broadcast." }, { status: 400 });
}
