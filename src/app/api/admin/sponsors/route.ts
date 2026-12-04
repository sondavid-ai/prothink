import { NextResponse } from "next/server";
import { requireAdmin, requireDatabase } from "@/lib/admin-route";
import { listSponsors, saveSponsor } from "@/lib/store";
import type { Sponsor } from "@/lib/types";

export async function GET(request: Request) {
  const denied = requireAdmin(request) || requireDatabase();
  if (denied) return denied;
  return NextResponse.json({ sponsors: await listSponsors() });
}

export async function POST(request: Request) {
  const denied = requireAdmin(request) || requireDatabase();
  if (denied) return denied;
  const body = (await request.json().catch(() => null)) as Partial<Sponsor> | null;
  if (!body?.slug || !body.name || !body.url || !body.barText || !body.weekStart) {
    return NextResponse.json({ error: "slug, name, url, barText, and weekStart are required." }, { status: 400 });
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(body.weekStart)) {
    return NextResponse.json({ error: "weekStart must be YYYY-MM-DD." }, { status: 400 });
  }
  const sponsor: Sponsor = {
    slug: body.slug,
    name: body.name,
    url: body.url,
    tagline: body.tagline || "",
    barText: body.barText,
    newsletterLine: body.newsletterLine || `Sponsored by ${body.name}.`,
    weekStart: body.weekStart,
    active: Boolean(body.active),
    productSlug: body.productSlug?.trim() || null,
  };
  await saveSponsor(sponsor);
  return NextResponse.json({ ok: true });
}
