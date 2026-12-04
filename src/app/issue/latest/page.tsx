import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { headers } from "next/headers";
import { connection } from "next/server";
import { topByCategory } from "@/lib/categories";
import { formatGrams, formatMoney, formatProteinPerUsd, perLocal, unitLabel } from "@/lib/format";
import { asCountry } from "@/lib/location";
import { mealFor } from "@/lib/digest";
import { weeklyMovement } from "@/lib/rank";
import { getActiveSponsor, getCatalog, recordPageview } from "@/lib/store";
import { CATEGORY_LABEL, COUNTRY_LABEL, USUAL_CURRENCY } from "@/lib/types";

export const metadata: Metadata = {
  title: "This week's letter",
  description: "A look at the Monday letter ProTh!nk would send from the board as it stands.",
};

export default function LatestIssuePage() {
  return (
    <Suspense fallback={<div className="h-40 border-2 border-ink/20" />}>
      <IssueBody />
    </Suspense>
  );
}

async function IssueBody() {
  await connection();
  const headerList = await headers();
  const [catalog, sponsor] = await Promise.all([getCatalog(), getActiveSponsor()]);
  await recordPageview("/issue/latest");
  const country = asCountry(headerList.get("x-prothink-country")) ?? "US";
  const currency = USUAL_CURRENCY[country];
  const unit = unitLabel(currency);
  const foods = catalog.entries.filter((entry) => entry.country === country);
  const top = foods.slice(0, 5);
  const today = new Date().toISOString().slice(0, 10);
  const movement = weeklyMovement(foods, catalog.fx, today);
  const movers = foods.filter((entry) => movement.bySlug[entry.slug]);

  return (
    <article>
      <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-muted">Monday letter · {COUNTRY_LABEL[country]}</p>
      <h1 className="mt-2 max-w-xl font-display text-4xl font-extrabold leading-none sm:text-5xl">
        Five foods, per {unit}.
      </h1>
      <p className="mt-4 max-w-xl text-sm text-muted">
        This is the letter the board would send for {COUNTRY_LABEL[country]} today. Every line is a checked price. Nothing is filled in to make the week look busy.
      </p>

      <ol className="mt-6 space-y-3">
        {top.map((entry, index) => (
          <li key={entry.slug} className="border-2 border-ink bg-card px-3 py-3">
            <p className="font-mono text-[11px] uppercase tracking-wide text-muted">{String(index + 1).padStart(2, "0")}</p>
            <Link href={`/food/${entry.slug}`} className="mt-1 block font-display text-2xl font-bold leading-tight">
              {entry.name}
            </Link>
            <p className="mt-1 text-sm text-muted">
              {entry.store} · {formatMoney(entry.priceLocal, entry.currency)} · {formatGrams(entry.proteinGrams)} g protein
            </p>
            <p className="mt-2 font-mono text-sm">
              {formatProteinPerUsd(perLocal(entry.proteinPerUsd, entry))} g protein per {unit}
            </p>
          </li>
        ))}
      </ol>

      {topByCategory(foods).length > 0 ? (
        <>
          <h2 className="mt-8 font-display text-2xl font-bold">Best in each category</h2>
          <ul className="mt-3 space-y-2 text-sm">
            {topByCategory(foods).map(({ category, entry }) => (
              <li key={category}>
                <span className="font-mono text-[11px] uppercase tracking-wide text-muted">{CATEGORY_LABEL[category]}</span>
                {" · "}
                <Link href={`/food/${entry.slug}`} className="font-semibold underline">
                  {entry.name}
                </Link>{" "}
                at {entry.store}, {formatProteinPerUsd(perLocal(entry.proteinPerUsd, entry))} g per {unit}
              </li>
            ))}
          </ul>
        </>
      ) : null}

      <h2 className="mt-8 font-display text-2xl font-bold">Since last week</h2>
      {movers.length === 0 ? (
        <p className="mt-2 max-w-xl text-sm">
          No food here has a price from the week before, so this letter does not claim a mover.
        </p>
      ) : (
        <ul className="mt-3 space-y-2 text-sm">
          {movers.map((entry) => {
            const change = movement.bySlug[entry.slug];
            if (!change) return null;
            const fell = change.priceDeltaUsd < 0;
            return (
              <li key={entry.slug}>
                <Link href={`/food/${entry.slug}`} className="font-semibold underline">
                  {entry.name}
                </Link>{" "}
                at {entry.store}: {fell ? "down" : "up"} {formatMoney(Math.abs(change.priceDeltaLocal), change.currency)},{" "}
                {change.rankDelta > 0 ? `up ${change.rankDelta}` : change.rankDelta < 0 ? `down ${Math.abs(change.rankDelta)}` : "same rank"}.
              </li>
            );
          })}
        </ul>
      )}

      <h2 className="mt-8 font-display text-2xl font-bold">One way to cook them</h2>
      <p className="mt-2 max-w-xl text-sm leading-relaxed">{mealFor()}</p>

      {sponsor?.active ? (
        <p className="mt-8 border-t-2 border-ink pt-4 text-sm">
          <a href={`/go/${sponsor.slug}`} className="font-semibold underline">
            {sponsor.newsletterLine}
          </a>
        </p>
      ) : null}

      <p className="mt-6 text-sm">
        <Link href={`/?country=${country}`} className="font-semibold underline">
          Open the {COUNTRY_LABEL[country]} board
        </Link>
      </p>
    </article>
  );
}
