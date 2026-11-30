import { NextResponse } from "next/server";
import { recordClick, getSponsorBySlug } from "@/lib/store";

function destination(url: string, request: Request): string | null {
  if (url.startsWith("/") && !url.startsWith("//") && !url.includes("\\")) {
    return new URL(url, request.url).toString();
  }
  try {
    const parsed = new URL(url);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") return parsed.toString();
  } catch {
    return null;
  }
  return null;
}

export async function GET(
  request: Request,
  context: { params: Promise<{ sponsor: string }> },
) {
  const { sponsor } = await context.params;
  const row = await getSponsorBySlug(sponsor);
  const target = row ? destination(row.url, request) : null;
  await recordClick(sponsor, request.headers.get("referer"));
  if (!target) return NextResponse.redirect(new URL("/sponsor", request.url));
  return NextResponse.redirect(target, 302);
}
