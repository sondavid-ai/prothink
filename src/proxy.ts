import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { COUNTRY_COOKIE, STORE_COOKIE, asCountry, resolveCountry } from "@/lib/location";

const YEAR_SECONDS = 60 * 60 * 24 * 365;

export function proxy(request: NextRequest) {
  const paramCountry = request.nextUrl.searchParams.get("country");
  const cookieCountry = request.cookies.get(COUNTRY_COOKIE)?.value;
  const country = resolveCountry({
    param: paramCountry,
    cookie: cookieCountry,
    ip: request.headers.get("x-vercel-ip-country"),
  });
  const paramStore = request.nextUrl.searchParams.get("store");
  const cookieStore = request.cookies.get(STORE_COOKIE)?.value ?? "";
  const store = paramStore != null ? paramStore : cookieStore;

  const headers = new Headers(request.headers);
  headers.set("x-prothink-country", country);
  headers.set("x-prothink-store", store);
  const response = NextResponse.next({ request: { headers } });

  if (asCountry(paramCountry) && cookieCountry !== country) {
    response.cookies.set(COUNTRY_COOKIE, country, { path: "/", maxAge: YEAR_SECONDS, sameSite: "lax" });
  }
  if (paramStore) {
    response.cookies.set(STORE_COOKIE, paramStore, { path: "/", maxAge: YEAR_SECONDS, sameSite: "lax" });
  }
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|.*\\..*).*)"],
};
