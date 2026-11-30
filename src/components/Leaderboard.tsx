"use client";

import Link from "next/link";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { formatDate, formatGrams, formatMoney, formatProteinPerUsd } from "@/lib/format";
import { CATEGORY_LABEL, COUNTRY_LABEL, type Category, type Country, type RankedEntry } from "@/lib/types";

type Filters = {
  q: string;
  country: string;
  store: string;
  category: string;
  sort: string;
};

export function Leaderboard({
  entries,
  initial,
}: {
  entries: RankedEntry[];
  initial: Filters;
}) {
  const [filters, setFilters] = useState<Filters>(initial);

  const stores = useMemo(() => {
    const pool = filters.country ? entries.filter((entry) => entry.country === filters.country) : entries;
    return [...new Set(pool.map((entry) => entry.store))].sort();
  }, [entries, filters.country]);

  const visible = useMemo(() => {
    const query = filters.q.trim().toLowerCase();
    const rows = entries.filter((entry) => {
      if (filters.country && entry.country !== filters.country) return false;
      if (filters.store && entry.store !== filters.store) return false;
      if (filters.category && entry.category !== filters.category) return false;
      if (!query) return true;
      const haystack = `${entry.name} ${entry.store} ${entry.category} ${COUNTRY_LABEL[entry.country]}`.toLowerCase();
      return haystack.includes(query);
    });
    const sorted = [...rows];
    if (filters.sort === "price") sorted.sort((a, b) => a.priceUsd - b.priceUsd);
    else if (filters.sort === "protein") sorted.sort((a, b) => b.proteinGrams - a.proteinGrams);
    else if (filters.sort === "name") sorted.sort((a, b) => a.name.localeCompare(b.name));
    else sorted.sort((a, b) => b.proteinPerUsd - a.proteinPerUsd);
    return sorted;
  }, [entries, filters]);

  useEffect(() => {
    const params = new URLSearchParams();
    if (filters.q) params.set("q", filters.q);
    if (filters.country) params.set("country", filters.country);
    if (filters.store) params.set("store", filters.store);
    if (filters.category) params.set("category", filters.category);
    if (filters.sort && filters.sort !== "proteinPerUsd") params.set("sort", filters.sort);
    const next = params.toString();
    const url = next ? `/?${next}` : "/";
    window.history.replaceState(null, "", url);
  }, [filters]);

  useEffect(() => {
    const query = filters.q.trim();
    if (!query || visible.length > 0) return;
    const handle = window.setTimeout(() => {
      void fetch("/api/search-miss", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          query,
          country: filters.country,
          store: filters.store,
          category: filters.category,
        }),
      });
    }, 700);
    return () => window.clearTimeout(handle);
  }, [filters, visible.length]);

  function update(patch: Partial<Filters>) {
    setFilters((current) => {
      const next = { ...current, ...patch };
      if (patch.country && patch.country !== current.country) next.store = "";
      return next;
    });
  }

  return (
    <div>
      <div className="sticky top-16 z-10 -mx-4 border-b-2 border-ink bg-paper/95 px-4 py-3 backdrop-blur">
        <label className="sr-only" htmlFor="food-search">
          Search foods
        </label>
        <input
          id="food-search"
          value={filters.q}
          onChange={(event) => update({ q: event.target.value })}
          placeholder="Search chicken, tuna, yogurt…"
          className="w-full border-2 border-ink bg-card px-3 py-3 text-base"
        />
        <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
          <Chip active={!filters.country} onClick={() => update({ country: "" })}>
            All
          </Chip>
          {(Object.keys(COUNTRY_LABEL) as Country[]).map((country) => (
            <Chip key={country} active={filters.country === country} onClick={() => update({ country })}>
              {COUNTRY_LABEL[country]}
            </Chip>
          ))}
        </div>
        <div className="mt-2 flex gap-2 overflow-x-auto pb-1">
          <Chip active={!filters.category} onClick={() => update({ category: "" })}>
            Any food
          </Chip>
          {(Object.keys(CATEGORY_LABEL) as Category[]).map((category) => (
            <Chip key={category} active={filters.category === category} onClick={() => update({ category })}>
              {CATEGORY_LABEL[category]}
            </Chip>
          ))}
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          <label className="flex items-center gap-2 text-sm">
            <span className="font-mono text-[11px] uppercase tracking-wide text-muted">Store</span>
            <select
              value={filters.store}
              onChange={(event) => update({ store: event.target.value })}
              className="border-2 border-ink bg-card px-2 py-2"
            >
              <option value="">All stores</option>
              {stores.map((store) => (
                <option key={store} value={store}>
                  {store}
                </option>
              ))}
            </select>
          </label>
          <label className="flex items-center gap-2 text-sm">
            <span className="font-mono text-[11px] uppercase tracking-wide text-muted">Sort</span>
            <select
              value={filters.sort || "proteinPerUsd"}
              onChange={(event) => update({ sort: event.target.value })}
              className="border-2 border-ink bg-card px-2 py-2"
            >
              <option value="proteinPerUsd">Protein per $1</option>
              <option value="protein">Protein in the pack</option>
              <option value="price">Lowest USD price</option>
              <option value="name">Name</option>
            </select>
          </label>
        </div>
      </div>

      <p className="mt-4 font-mono text-xs uppercase tracking-wide text-muted">
        {visible.length} {visible.length === 1 ? "food" : "foods"}
        {filters.sort === "proteinPerUsd" || !filters.sort ? " · best protein per dollar first" : ""}
      </p>

      {visible.length === 0 ? (
        <div className="mt-4 border-2 border-dashed border-ink p-6">
          <p className="font-display text-2xl font-bold">Nothing checked matches that.</p>
          <p className="mt-2 text-sm text-muted">
            Try another store, or send the shelf price if you have the label.
          </p>
          <Link href="/submit" className="mt-4 inline-block border-2 border-ink bg-lime px-3 py-2 font-semibold">
            Submit a price
          </Link>
        </div>
      ) : (
        <ol className="mt-3 space-y-3">
          {visible.map((entry, index) => (
            <li key={entry.slug}>
              <article className="border-2 border-ink bg-card shadow-[4px_4px_0_#141414]">
                <Link href={`/food/${entry.slug}`} className="block px-3 py-3 sm:px-4">
                  <div className="flex items-start gap-3">
                    <span className="mt-1 w-7 shrink-0 font-mono text-sm text-muted">{String(index + 1).padStart(2, "0")}</span>
                    <div className="min-w-0 flex-1">
                      <h2 className="font-display text-xl font-bold leading-tight">{entry.name}</h2>
                      <p className="mt-1 text-sm text-muted">
                        {entry.store} · {COUNTRY_LABEL[entry.country]} · {CATEGORY_LABEL[entry.category]}
                      </p>
                      <p className="mt-2 text-sm">
                        {entry.packageLabel}
                        <span className="text-muted"> · </span>
                        {formatMoney(entry.priceLocal, entry.currency)}
                        <span className="text-muted"> · </span>
                        {formatMoney(entry.priceUsd, "USD")}
                        <span className="text-muted"> · </span>
                        {formatGrams(entry.proteinGrams)} g protein
                      </p>
                    </div>
                    <div className={`shrink-0 px-2 py-1 text-right ${index < 3 ? "bg-lime" : "bg-paper"}`}>
                      <div className="font-mono text-2xl font-semibold leading-none">{formatProteinPerUsd(entry.proteinPerUsd)}</div>
                      <div className="mt-1 font-mono text-[10px] uppercase tracking-wide">g / $1</div>
                    </div>
                  </div>
                </Link>
                <div className="flex items-center justify-between gap-3 border-t-2 border-ink px-3 py-2 text-xs sm:px-4">
                  <span className="text-muted">Checked {formatDate(entry.lastChecked)}</span>
                  <a href={entry.sourceUrl} target="_blank" rel="noreferrer" className="font-semibold underline">
                    Source
                  </a>
                </div>
              </article>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

function Chip({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`shrink-0 border-2 border-ink px-3 py-2 text-sm font-medium ${active ? "bg-ink text-lime" : "bg-card"}`}
    >
      {children}
    </button>
  );
}
