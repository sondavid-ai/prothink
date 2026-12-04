import { NextResponse } from "next/server";
import { requireAdmin, requireDatabase } from "@/lib/admin-route";
import { getCatalog, slugify, upsertEntry } from "@/lib/store";
import { CATEGORIES, COUNTRIES, CURRENCIES, type Category, type Country, type Currency } from "@/lib/types";

export async function GET(request: Request) {
  const denied = requireAdmin(request);
  if (denied) return denied;
  const catalog = await getCatalog();
  return NextResponse.json({ source: catalog.source, fxAsOf: catalog.fxAsOf, entries: catalog.entries });
}

export async function POST(request: Request) {
  const denied = requireAdmin(request) || requireDatabase();
  if (denied) return denied;
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return NextResponse.json({ error: "JSON body required." }, { status: 400 });
  const name = String(body.name || "").trim();
  const store = String(body.store || "").trim();
  const country = String(body.country || "");
  const category = String(body.category || "");
  const currency = String(body.currency || "");
  const packageLabel = String(body.packageLabel || "").trim();
  const sourceUrl = String(body.sourceUrl || "").trim();
  const checkedOn = String(body.checkedOn || "").slice(0, 10);
  const priceLocal = Number(body.priceLocal);
  const proteinGrams = Number(body.proteinGrams);
  const packageGrams = body.packageGrams == null || body.packageGrams === "" ? null : Number(body.packageGrams);
  const kcal = body.kcal == null || body.kcal === "" ? null : Number(body.kcal);
  if (!(COUNTRIES as readonly string[]).includes(country)) return NextResponse.json({ error: "Unknown country." }, { status: 400 });
  if (!(CATEGORIES as readonly string[]).includes(category)) return NextResponse.json({ error: "Unknown category." }, { status: 400 });
  if (!(CURRENCIES as readonly string[]).includes(currency)) return NextResponse.json({ error: "Unknown currency." }, { status: 400 });
  if (!name || !store || !packageLabel || !sourceUrl.startsWith("http")) {
    return NextResponse.json({ error: "name, store, packageLabel, and an http(s) sourceUrl are required." }, { status: 400 });
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(checkedOn)) return NextResponse.json({ error: "checkedOn must be YYYY-MM-DD." }, { status: 400 });
  if (!(priceLocal > 0) || !(proteinGrams > 0)) return NextResponse.json({ error: "price and protein must be above zero." }, { status: 400 });
  if (kcal != null && !(kcal > 0)) return NextResponse.json({ error: "kcal must be above zero, or omitted." }, { status: 400 });
  const slug = String(body.slug || "").trim() || slugify(`${name}-${store}-${country}`);
  await upsertEntry({
    slug,
    name,
    store,
    country: country as Country,
    category: category as Category,
    packageLabel,
    packageGrams,
    proteinGrams,
    kcal,
    currency: currency as Currency,
    priceLocal,
    checkedOn,
    sourceUrl,
    notes: String(body.notes || ""),
  });
  return NextResponse.json({ ok: true, slug });
}
