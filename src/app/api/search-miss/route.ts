import { NextResponse } from "next/server";
import { recordSearchMiss } from "@/lib/store";

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as {
    query?: string;
    country?: string;
    store?: string;
    category?: string;
  } | null;
  const query = String(body?.query || "").trim();
  if (query.length < 2) return NextResponse.json({ ok: true, stored: false });
  const stored = await recordSearchMiss({
    query,
    country: body?.country,
    store: body?.store,
    category: body?.category,
  });
  return NextResponse.json({ ok: true, stored });
}
