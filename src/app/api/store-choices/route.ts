import { NextResponse } from "next/server";
import { recordStoreChoices } from "@/lib/store";
import { COUNTRIES, type Country } from "@/lib/types";

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as { country?: string; stores?: unknown } | null;
  const country = String(body?.country || "");
  if (!(COUNTRIES as readonly string[]).includes(country)) {
    return NextResponse.json({ error: "Unknown country." }, { status: 400 });
  }
  const stores = Array.isArray(body?.stores)
    ? body.stores.filter((item): item is string => typeof item === "string").map((item) => item.trim()).filter(Boolean)
    : [];
  if (stores.length === 0 || stores.length > 12 || stores.some((store) => store.length > 80)) {
    return NextResponse.json({ ok: true, stored: false });
  }
  const stored = await recordStoreChoices(country as Country, stores);
  return NextResponse.json({ ok: true, stored });
}
