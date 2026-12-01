import { Suspense } from "react";
import { headers } from "next/headers";
import { connection } from "next/server";
import { BoardHeadline } from "@/components/BoardHeadline";
import { HowWeCalculate } from "@/components/HowWeCalculate";
import { Leaderboard } from "@/components/Leaderboard";
import { asCountry, resolveStore, storesByCountry } from "@/lib/location";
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
  const country = asCountry(headerList.get("x-prothink-country")) ?? "US";
  const store = resolveStore({
    param: headerList.get("x-prothink-store"),
    available: storesByCountry(catalog.entries)[country],
  });
  const goalParam = one("goal");
  const goal: Goal = goalParam === "cut" || goalParam === "bulk" ? goalParam : "all";
  const today = new Date().toISOString().slice(0, 10);
  const sponsorProduct =
    sponsor?.active && sponsor.productSlug
      ? (catalog.entries.find((entry) => entry.slug === sponsor.productSlug) ?? null)
      : null;
  const proof = stats.subscribers != null && stats.subscribers >= 100 ? stats.subscribers : null;

  return (
    <div>
      <BoardHeadline country={country} />
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <HowWeCalculate fxAsOf={catalog.fxAsOf} />
        {catalog.notice ? <p className="text-sm text-muted">{catalog.notice}</p> : null}
      </div>
      <div className="mt-6">
        <Leaderboard
          entries={catalog.entries}
          fx={catalog.fx}
          today={today}
          sponsorPick={sponsorProduct}
          sponsorName={sponsorProduct ? sponsor?.name ?? null : null}
          subscriberProof={proof}
          initial={{
            q: one("q"),
            country,
            store,
            category: one("category"),
            sort: one("sort") || "proteinPerUsd",
            goal,
            mine: one("mine") === "1",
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
