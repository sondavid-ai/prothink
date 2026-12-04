import { neon, type NeonQueryFunction } from "@neondatabase/serverless";
import { drizzle, type NeonHttpDatabase } from "drizzle-orm/neon-http";
import * as schema from "./schema";

export type Sql = NeonQueryFunction<false, false>;
export type Database = NeonHttpDatabase<typeof schema>;

let sqlClient: Sql | null = null;
let database: Database | null = null;
let boundUrl: string | null = null;

function bind(url: string): void {
  if (sqlClient && boundUrl === url) return;
  sqlClient = neon(url);
  database = drizzle(sqlClient, { schema });
  boundUrl = url;
}

/** Null when DATABASE_URL is unset. Never constructs a client at import time. */
export function getSql(): Sql | null {
  const url = process.env.DATABASE_URL;
  if (!url) return null;
  bind(url);
  return sqlClient;
}

/** Drizzle handle for the same Neon connection. Null when DATABASE_URL is unset. */
export function getDb(): Database | null {
  const url = process.env.DATABASE_URL;
  if (!url) return null;
  bind(url);
  return database;
}
