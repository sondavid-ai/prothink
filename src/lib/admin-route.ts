import { NextResponse } from "next/server";
import { adminConfigured, isAdminRequest } from "./admin";
import { databaseReady } from "./store";

export function requireAdmin(request: Request): NextResponse | null {
  if (!adminConfigured()) {
    return NextResponse.json({ error: "Admin is disabled until ADMIN_TOKEN is set." }, { status: 503 });
  }
  if (!isAdminRequest(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  return null;
}

export function requireDatabase(): NextResponse | null {
  if (!databaseReady()) {
    return NextResponse.json({ error: "Database is not connected." }, { status: 503 });
  }
  return null;
}
