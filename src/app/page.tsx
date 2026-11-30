import { Suspense } from "react";
import { connection } from "next/server";
import { Leaderboard } from "@/components/Leaderboard";
import { formatDate } from "@/lib/format";
import { getCatalog, recordPageview } from "@/lib/store";

export default function HomePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <Suspense fallback={<BoardSkeleton />}>
      <HomeBoard searchParams={searchParams} />
    </Suspense>
  );
}

async function HomeBoard({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await connection();
  const params = await searchParams;
  const catalog = await getCatalog();
  await recordPageview("/");
  const one = (key: string) => {
    const value = params[key];
    return Array.isArray(value) ? value[0] || "" : value || "";
  };

  return (
    <div>
      <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-muted">Grams of protein per US dollar</p>
      <h1 className="mt-1 max-w-xl font-display text-3xl font-extrabold leading-none sm:text-5xl">
        Ranked by protein per dollar.
      </h1>
      <p className="mt-2 max-w-2xl text-sm text-muted">
        Checked shelf prices. USD uses the FX table from {formatDate(catalog.fxAsOf)}, not a live rate.
        {catalog.notice ? ` ${catalog.notice}` : ""}
      </p>
      <div className="mt-6">
        <Leaderboard
          entries={catalog.entries}
          initial={{
            q: one("q"),
            country: one("country"),
            store: one("store"),
            category: one("category"),
            sort: one("sort") || "proteinPerUsd",
          }}
        />
      </div>
    </div>
  );
}

function BoardSkeleton() {
  return (
    <div>
      <div className="h-4 w-40 bg-ink/10" />
      <div className="mt-3 h-16 w-full max-w-xl bg-ink/10" />
      <div className="mt-6 space-y-3">
        {Array.from({ length: 6 }, (_, index) => (
          <div key={index} className="h-28 border-2 border-ink/20 bg-card" />
        ))}
      </div>
    </div>
  );
}
