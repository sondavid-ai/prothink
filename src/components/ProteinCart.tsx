"use client";

import { useEffect, useMemo, useState } from "react";
import { buildProteinCart } from "@/lib/cart";
import { formatGrams, formatMoney } from "@/lib/format";
import { LOCATION_EVENT, type LocationChoice } from "@/lib/location";
import { COUNTRY_LABEL, type Country, type RankedEntry } from "@/lib/types";

export function ProteinCartBuilder({
  entries,
  initial,
  sponsorName,
}: {
  entries: RankedEntry[];
  initial: { budget: number; country: Country; store: string };
  sponsorName: string | null;
}) {
  const [budget, setBudget] = useState(initial.budget > 0 ? initial.budget : 20);
  const [country, setCountry] = useState<Country>(initial.country);
  const [store, setStore] = useState(initial.store);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    function onLocation(event: Event) {
      const detail = (event as CustomEvent<LocationChoice>).detail;
      if (!detail) return;
      setCountry(detail.country);
      setStore(detail.store);
    }
    window.addEventListener(LOCATION_EVENT, onLocation);
    return () => window.removeEventListener(LOCATION_EVENT, onLocation);
  }, []);

  const cart = useMemo(() => {
    const pool = entries
      .filter((entry) => entry.country === country && (!store || entry.store === store))
      .slice(0, 12);
    return buildProteinCart(pool, budget);
  }, [budget, country, entries, store]);

  useEffect(() => {
    const params = new URLSearchParams();
    params.set("budget", String(budget));
    if (country) params.set("country", country);
    if (store) params.set("store", store);
    window.history.replaceState(null, "", `/cart?${params.toString()}`);
  }, [budget, country, store]);

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div>
      <label className="block text-sm font-medium">
        Budget in USD
        <input
          type="number"
          min="1"
          step="1"
          value={budget}
          onChange={(event) => setBudget(Math.max(1, Number(event.target.value) || 1))}
          className="mt-1 w-full border-2 border-ink bg-card px-3 py-3 font-mono text-2xl"
        />
      </label>
      <p className="mt-3 font-mono text-xs uppercase tracking-wide text-muted">
        {COUNTRY_LABEL[country]}
        {store ? ` · ${store}` : " · All stores"}
      </p>

      {sponsorName ? (
        <p className="mt-4 border-2 border-ink bg-ink px-3 py-2 font-mono text-xs uppercase tracking-wide text-lime">
          Presented by {sponsorName}
        </p>
      ) : null}

      <div className="mt-4 flex items-end justify-between gap-3 border-2 border-ink bg-lime px-3 py-3">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-wide">Protein in the cart</p>
          <p className="font-mono text-4xl font-semibold leading-none">{formatGrams(cart.proteinGrams)} g</p>
        </div>
        <p className="font-mono text-sm">${cart.spentUsd.toFixed(2)} of ${cart.budgetUsd.toFixed(0)}</p>
      </div>

      {cart.lines.length === 0 ? (
        <p className="mt-4 border-2 border-dashed border-ink p-4 text-sm">Nothing in the top of this board fits that budget.</p>
      ) : (
        <ul className="mt-4 space-y-3">
          {cart.lines.map((line) => (
            <li key={line.entry.slug} className="border-2 border-ink bg-card px-3 py-3">
              <p className="font-display text-xl font-bold leading-tight">
                {line.quantity} × {line.entry.name}
              </p>
              <p className="mt-1 text-sm text-muted">
                {line.entry.store} · {formatMoney(line.entry.priceLocal, line.entry.currency)} each
              </p>
              <p className="mt-1 font-mono text-xs uppercase tracking-wide">
                {formatGrams(line.entry.proteinGrams * line.quantity)} g protein · ${ (line.entry.priceUsd * line.quantity).toFixed(2) }
              </p>
            </li>
          ))}
        </ul>
      )}

      <button type="button" onClick={() => void copyLink()} className="mt-4 border-2 border-ink bg-card px-3 py-2 text-sm font-semibold">
        {copied ? "Link copied" : "Copy cart link"}
      </button>
      <p className="mt-3 text-sm text-muted">
        Built from the top 12 foods in this country and store, three packs max, using the last checked shelf price in USD.
      </p>
    </div>
  );
}
