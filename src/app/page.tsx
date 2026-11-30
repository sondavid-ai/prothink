import { Suspense } from "react";
import { headers } from "next/headers";
import { connection } from "next/server";
import { HowWeCalculate } from "@/components/HowWeCalculate";
import { Leaderboard } from "@/components/Leaderboard";
import { countryFromIp, weeklyMovement } from "@/lib/rank";
import { getActiveSponsor, getCatalog, getPublicStats, recordPageview } from "@/lib/store";
import type { Goal } from "@/lib/types";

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
  const [params, headerList] = await Promise.all([searchParams, headers()]);
  const catalog = await getCatalog();
  const [sponsor, stats] = await Promise.all([getActiveSponsor(), getPublicStats()]);
  await recordPageview("/");
  const one = (key: string) => {
    const value = params[key];
    return Array.isArray(value) ? value[0] || "" : value || "";
  };
  const requestedCountry = one("country");
  const country =
    requestedCountry === "all"
      ? ""
      : requestedCountry || countryFromIp(headerList.get("x-vercel-ip-country"));
  const goalParam = one("goal");
  const goal: Goal = goalParam === "cut" || goalParam === "bulk" ? goalParam : "all";
  const today = new Date().toISOString().slice(0, 10);
  const movement = weeklyMovement(catalog.entries, catalog.fx, today);
  const sponsorPick =
    sponsor?.active && sponsor.productSlug
      ? (catalog.entries.find((entry) => entry.slug === sponsor.productSlug) ?? null)
      : null;
  const proof = stats.subscribers != null && stats.subscribers >= 100 ? stats.subscribers : null;

  return (
    <div>
      <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-muted">Grams of protein per US dollar</p>
      <h1 className="mt-1 max-w-xl font-display text-3xl font-extrabold leading-none sm:text-5xl">
        Most gains per dollar. Checked shelf prices, no vibes.
      </h1>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <HowWeCalculate fxAsOf={catalog.fxAsOf} />
        {catalog.notice ? <p className="text-sm text-muted">{catalog.notice}</p> : null}
      </div>
      <div className="mt-6">
        <Leaderboard
          entries={catalog.entries}
          movement={movement.bySlug}
          biggestDrop={movement.biggestDrop}
          sponsorPick={sponsorPick}
          sponsorName={sponsorPick ? sponsor?.name ?? null : null}
          subscriberProof={proof}
          initial={{
            q: one("q"),
            country,
            store: one("store"),
            category: one("category"),
            sort: one("sort") || "proteinPerUsd",
            goal,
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
