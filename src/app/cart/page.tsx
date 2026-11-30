import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import { ProteinCartBuilder } from "@/components/ProteinCart";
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
  const params = await searchParams;
  const [catalog, sponsor] = await Promise.all([getCatalog(), getActiveSponsor()]);
  await recordPageview("/cart");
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
            budget: Number.isFinite(budget) && budget > 0 ? budget : 20,
            country: one("country"),
            store: one("store"),
          }}
        />
      </div>
    </div>
  );
}
