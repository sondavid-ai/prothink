import { NextResponse } from "next/server";
import { requireAdmin, requireDatabase } from "@/lib/admin-route";
import { listFx, upsertFx } from "@/lib/store";
import { CURRENCIES, type Currency, type FxRate } from "@/lib/types";

export async function GET(request: Request) {
  const denied = requireAdmin(request);
  if (denied) return denied;
  return NextResponse.json({ rates: await listFx() });
}

export async function POST(request: Request) {
  const denied = requireAdmin(request) || requireDatabase();
  if (denied) return denied;
  const body = (await request.json().catch(() => null)) as Partial<FxRate> | null;
  const currency = String(body?.currency || "");
  const usdPerUnit = Number(body?.usdPerUnit);
  const asOf = String(body?.asOf || "").slice(0, 10);
  const source = String(body?.source || "").trim();
  if (!(CURRENCIES as readonly string[]).includes(currency)) {
    return NextResponse.json({ error: "Unknown currency." }, { status: 400 });
  }
  if (!(usdPerUnit > 0) || !/^\d{4}-\d{2}-\d{2}$/.test(asOf) || source.length < 8) {
    return NextResponse.json({ error: "usdPerUnit, asOf (YYYY-MM-DD), and a source note are required." }, { status: 400 });
  }
  await upsertFx({ currency: currency as Currency, usdPerUnit, asOf, source });
  return NextResponse.json({ ok: true });
}
