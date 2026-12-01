import type { Metadata } from "next";
import { Suspense } from "react";
import { headers } from "next/headers";
import { connection } from "next/server";
import { ProteinCartBuilder } from "@/components/ProteinCart";
import { DEFAULT_BUDGET } from "@/lib/cart";
import { asCountry, resolveStore, storesByCountry } from "@/lib/location";
import { getActiveSponsor, getCatalog, recordPageview } from "@/lib/store";

export const metadata: Metadata = {
  title: "Protein cart",
  description: "The cheapest cart of top-ranked foods that fits a budget, by country and store.",
};

export default function CartPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <Suspense fallback={<div className="h-40 border-2 border-ink/20" />}>
      <CartBody searchParams={searchParams} />
    </Suspense>
  );
}

async function CartBody({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await connection();
  const [params, headerList] = await Promise.all([searchParams, headers()]);
  const [catalog, sponsor] = await Promise.all([getCatalog(), getActiveSponsor()]);
  await recordPageview("/cart");
  const country = asCountry(headerList.get("x-prothink-country")) ?? "US";
  const store = resolveStore({
    param: headerList.get("x-prothink-store"),
    available: storesByCountry(catalog.entries)[country],
  });
  const one = (key: string) => {
    const value = params[key];
    return Array.isArray(value) ? value[0] || "" : value || "";
  };
  const budget = Number(one("budget"));

  return (
    <div>
      <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-muted">Weekly protein cart</p>
      <h1 className="mt-2 max-w-xl font-display text-4xl font-extrabold leading-none sm:text-5xl">
        The most protein that fits the budget.
      </h1>
      <div className="mt-6">
        <ProteinCartBuilder
          entries={catalog.entries}
          sponsorName={sponsor?.active ? sponsor.name : null}
          initial={{
            budget: Number.isFinite(budget) && budget > 0 ? budget : DEFAULT_BUDGET[country],
            country,
            store,
          }}
        />
      </div>
    </div>
  );
}
