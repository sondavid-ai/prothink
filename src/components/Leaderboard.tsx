"use client";

import Link from "next/link";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { SignupForm } from "@/components/SignupForm";
import { formatDate, formatGrams, formatMoney, formatProteinPerUsd, perLocal, unitLabel } from "@/lib/format";
import { servingsCaption } from "@/lib/servings";
import { StorePrompt, useMyStores } from "@/components/StorePrompt";
import { missingStores } from "@/lib/gaps";
import { LOCATION_EVENT, type LocationChoice } from "@/lib/location";
import { MY_STORES_EVENT } from "@/lib/my-stores";
import { applyGoal, formatMovement, weeklyMovement, type Movement } from "@/lib/rank";
import { asCategory, CATEGORIES, CATEGORY_LABEL, COUNTRY_LABEL, type Country, type FxRate, type Goal, type RankedEntry } from "@/lib/types";

type Filters = {
  q: string;
  country: string;
  store: string;
  category: string;
  sort: string;
  goal: Goal;
  mine: boolean;
};

export function Leaderboard({
  entries,
  fx,
  today,
  initial,
  sponsorPick,
  sponsorName,
  subscriberProof,
}: {
  entries: RankedEntry[];
  fx: FxRate[];
  today: string;
  initial: Filters;
  sponsorPick: RankedEntry | null;
  sponsorName: string | null;
  subscriberProof: number | null;
}) {
  const [filters, setFilters] = useState<Filters>({ ...initial, category: asCategory(initial.category) });
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [promptForced, setPromptForced] = useState(false);
  const country = (filters.country || "US") as Country;
  const myStores = useMyStores(country);
  const movement = useMemo(
    () => weeklyMovement(entries.filter((entry) => entry.country === filters.country), fx, today),
    [entries, filters.country, fx, today],
  );
  const activePick = sponsorPick && sponsorPick.country === filters.country ? sponsorPick : null;

  const { visible, hiddenForMissingKcal } = useMemo(() => {
    const query = filters.q.trim().toLowerCase();
    const rows = entries.filter((entry) => {
      if (filters.country && entry.country !== filters.country) return false;
      if (filters.mine && !myStores.stores.includes(entry.store)) return false;
      if (!filters.mine && filters.store && entry.store !== filters.store) return false;
      if (filters.category && entry.category !== filters.category) return false;
      if (!query) return true;
      const haystack = `${entry.name} ${entry.store} ${entry.category} ${COUNTRY_LABEL[entry.country]}`.toLowerCase();
      return haystack.includes(query);
    });
    const applied = applyGoal(rows, filters.goal, filters.sort);
    return { visible: applied.rows, hiddenForMissingKcal: applied.hiddenForMissingKcal };
  }, [entries, filters, myStores.stores]);

  useEffect(() => {
    const params = new URLSearchParams();
    if (filters.q) params.set("q", filters.q);
    params.set("country", filters.country || "US");
    if (filters.store) params.set("store", filters.store);
    if (filters.category) params.set("category", filters.category);
    if (filters.sort && filters.sort !== "proteinPerUsd") params.set("sort", filters.sort);
    if (filters.goal !== "all") params.set("goal", filters.goal);
    if (filters.mine) params.set("mine", "1");
    const next = params.toString();
    window.history.replaceState(null, "", next ? `/?${next}` : "/");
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

  useEffect(() => {
    function onMine(event: Event) {
      const detail = (event as CustomEvent<{ country: Country; stores: string[] }>).detail;
      if (!detail || detail.country !== country || detail.stores.length === 0) return;
      setFilters((current) => ({ ...current, mine: true }));
      setPromptForced(false);
    }
    window.addEventListener(MY_STORES_EVENT, onMine);
    return () => window.removeEventListener(MY_STORES_EVENT, onMine);
  }, [country]);

  useEffect(() => {
    function onLocation(event: Event) {
      const detail = (event as CustomEvent<LocationChoice>).detail;
      if (!detail) return;
      setFilters((current) => ({ ...current, country: detail.country, store: detail.store }));
    }
    window.addEventListener(LOCATION_EVENT, onLocation);
    return () => window.removeEventListener(LOCATION_EVENT, onLocation);
  }, []);

  function update(patch: Partial<Filters>) {
    setFilters((current) => {
      const next = { ...current, ...patch };
      if (patch.country != null && patch.country !== current.country) next.store = "";
      return next;
    });
  }

  const hero = visible[0];
  const goalQuery = filters.goal === "all" ? "" : `?goal=${filters.goal}`;
  const filterCount = Number(filters.sort !== "proteinPerUsd");
  const categoryTabs = CATEGORIES.filter(
    (category) => category !== "other" || entries.some((entry) => entry.country === country && entry.category === "other"),
  );
  const cards: ReactNode[] = [];
  let sponsorPlaced = false;
  visible.forEach((entry, index) => {
    if (index === 3 && activePick && sponsorName) {
      cards.push(<SponsoredPick key="sponsored-pick" entry={activePick} sponsorName={sponsorName} />);
      sponsorPlaced = true;
    }
    cards.push(
      <FoodCard
        key={entry.slug}
        entry={entry}
        rank={index + 1}
        goal={filters.goal}
        href={`/food/${entry.slug}${goalQuery}`}
        movement={movement.bySlug[entry.slug]}
      />,
    );
    if (index === 4) {
      cards.push(
        <li key="inline-signup">
          <article className="border-2 border-ink bg-card p-4 shadow-[4px_4px_0_#141414]">
            <h2 className="font-display text-2xl font-bold leading-tight">Get next Monday&apos;s top 5 before the board updates.</h2>
            <div className="mt-3">
              <SignupForm id="signup-inline" button="Send it Monday" proof={subscriberProof} lead="" />
            </div>
          </article>
        </li>,
      );
    }
  });
  if (!sponsorPlaced && activePick && sponsorName && visible.length >= 3) {
    cards.push(<SponsoredPick key="sponsored-pick" entry={activePick} sponsorName={sponsorName} />);
  }

  const gaps = missingStores(
    country,
    entries.filter((entry) => entry.country === country).map((entry) => entry.store),
  );
  const showPrompt = (!myStores.asked && !myStores.pending) || promptForced;
  const mineWithoutStores = filters.mine && myStores.stores.length === 0;

  return (
    <div>
      <StorePrompt
        key={`${country}:${showPrompt ? "open" : "shut"}:${myStores.stores.join("|")}`}
        country={country}
        stores={[...new Set(entries.filter((entry) => entry.country === country).map((entry) => entry.store))].sort()}
        open={showPrompt}
        onClose={() => setPromptForced(false)}
      />
      {movement.biggestDrop ? (
        <Link href={`/food/${movement.biggestDrop.slug}`} className="mb-4 block border-2 border-ink bg-lime px-3 py-3">
          <p className="font-mono text-[11px] uppercase tracking-[0.16em]">Biggest drop this week</p>
          <p className="mt-1 font-display text-2xl font-bold leading-tight">{movement.biggestDrop.name}</p>
          <p className="mt-1 font-mono text-sm">
            −{formatMoney(Math.abs(movement.biggestDrop.priceDeltaLocal), movement.biggestDrop.currency)} · {movement.biggestDrop.store}
          </p>
        </Link>
      ) : null}

      {hero ? (
        <Link href={`/food/${hero.slug}${goalQuery}`} className="mb-4 block border-2 border-ink bg-ink p-4 text-paper shadow-[4px_4px_0_#dff25a]">
          <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-lime">#1 this week</p>
          <h2 className="mt-2 font-display text-3xl font-extrabold leading-none">{hero.name}</h2>
          <p className="mt-2 text-sm text-paper/80">{hero.store}</p>
          <p className="mt-4 font-mono text-5xl font-semibold leading-none text-lime">{formatProteinPerUsd(perLocal(hero.proteinPerUsd, hero))}</p>
          <p className="mt-1 font-mono text-xs uppercase tracking-wide text-paper/80">g protein per {unitLabel(hero.currency)}</p>
          {servingsCaption(hero) ? <p className="mt-3 text-sm text-paper/80">{servingsCaption(hero)}</p> : null}
        </Link>
      ) : null}

      <div className="sticky top-[6.5rem] z-10 -mx-4 border-b-2 border-ink bg-paper/95 px-4 py-3 backdrop-blur">
        <div className="flex gap-2">
          <label className="sr-only" htmlFor="food-search">
            Search foods
          </label>
          <input
            id="food-search"
            value={filters.q}
            onChange={(event) => update({ q: event.target.value })}
            placeholder="Search chicken, tuna, yogurt…"
            className="min-w-0 flex-1 border-2 border-ink bg-card px-3 py-3 text-base"
          />
          <button
            type="button"
            onClick={() => setFiltersOpen(true)}
            className="shrink-0 border-2 border-ink bg-card px-3 py-3 text-sm font-semibold"
          >
            Filters{filterCount ? ` ${filterCount}` : ""}
          </button>
        </div>
        <div className="mt-3 grid grid-cols-2 border-2 border-ink" role="group" aria-label="Board">
          <button
            type="button"
            aria-pressed={!filters.mine}
            onClick={() => update({ mine: false })}
            className={`px-2 py-2 text-sm font-semibold ${filters.mine ? "bg-card" : "bg-ink text-lime"}`}
          >
            Board
          </button>
          <button
            type="button"
            aria-pressed={filters.mine}
            onClick={() => update({ mine: true })}
            className={`px-2 py-2 text-sm font-semibold ${filters.mine ? "bg-ink text-lime" : "bg-card"}`}
          >
            My store
          </button>
        </div>
        <div className="mt-3 grid grid-cols-3 border-2 border-ink" role="group" aria-label="Goal">
          {(
            [
              ["all", "All"],
              ["cut", "Cutting 🔪"],
              ["bulk", "Bulking 💪"],
            ] as const
          ).map(([goal, label]) => (
            <button
              key={goal}
              type="button"
              aria-pressed={filters.goal === goal}
              onClick={() => update({ goal })}
              className={`px-1 py-2 text-center text-xs font-semibold sm:text-sm ${filters.goal === goal ? "bg-ink text-lime" : "bg-card"}`}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="-mx-4 mt-3 flex gap-2 overflow-x-auto px-4 pb-1" role="tablist" aria-label="Category">
          <button
            type="button"
            role="tab"
            aria-selected={!filters.category}
            onClick={() => update({ category: "" })}
            className={`shrink-0 border-2 border-ink px-3 py-2 text-sm font-semibold ${filters.category ? "bg-card" : "bg-ink text-lime"}`}
          >
            All
          </button>
          {categoryTabs.map((category) => (
            <button
              key={category}
              type="button"
              role="tab"
              aria-selected={filters.category === category}
              onClick={() => update({ category })}
              className={`shrink-0 border-2 border-ink px-3 py-2 text-sm font-semibold ${filters.category === category ? "bg-ink text-lime" : "bg-card"}`}
            >
              {CATEGORY_LABEL[category]}
            </button>
          ))}
        </div>
      </div>

      <p className="mt-4 font-mono text-xs uppercase tracking-wide text-muted">
        {visible.length} {visible.length === 1 ? "food" : "foods"}
      </p>
      {gaps.length > 0 ? (
        <p className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-sm">
          {gaps.map((store) => (
            <Link key={store} href={`/submit?store=${encodeURIComponent(store)}`} className="font-semibold underline">
              Help us rank {store} →
            </Link>
          ))}
        </p>
      ) : null}
      {filters.goal !== "all" && hiddenForMissingKcal > 0 ? (
        <p className="mt-1 text-sm text-muted">
          {hiddenForMissingKcal} {hiddenForMissingKcal === 1 ? "food" : "foods"} hidden: calories not checked yet.
        </p>
      ) : null}

      {mineWithoutStores ? (
        <div className="mt-4 border-2 border-dashed border-ink p-6">
          <p className="font-display text-2xl font-bold">No stores picked yet.</p>
          <button type="button" onClick={() => setPromptForced(true)} className="mt-4 border-2 border-ink bg-lime px-3 py-2 font-semibold">
            Where do you shop?
          </button>
        </div>
      ) : visible.length === 0 ? (
        <div className="mt-4 border-2 border-dashed border-ink p-6">
          <p className="font-display text-2xl font-bold">Nothing checked matches that.</p>
          {filters.q.trim() ? (
            <>
              <p className="mt-2 text-sm">We&apos;ll email you when we check {filters.q.trim()}.</p>
              <div className="mt-4">
                <SignupForm id="signup-miss" searchQuery={filters.q.trim()} button="Email me" lead="" proof={subscriberProof} />
              </div>
            </>
          ) : (
            <Link href="/submit" className="mt-4 inline-block border-2 border-ink bg-lime px-3 py-2 font-semibold">
              Submit a price
            </Link>
          )}
        </div>
      ) : (
        <ol className="mt-3 space-y-3">{cards}</ol>
      )}

      {filtersOpen ? (
        <div className="fixed inset-0 z-30 flex items-end bg-ink/40" onClick={() => setFiltersOpen(false)}>
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="filters-title"
            className="max-h-[85vh] w-full overflow-auto border-t-2 border-ink bg-paper p-4"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3">
              <h2 id="filters-title" className="font-display text-2xl font-bold">
                Filters
              </h2>
              <button type="button" onClick={() => setFiltersOpen(false)} className="border-2 border-ink bg-lime px-3 py-2 text-sm font-semibold">
                Done
              </button>
            </div>
            <label className="mt-4 block text-sm font-medium">
              Sort
              <select
                value={filters.sort || "proteinPerUsd"}
                onChange={(event) => update({ sort: event.target.value })}
                className="mt-1 w-full border-2 border-ink bg-card px-3 py-3"
              >
                <option value="proteinPerUsd">{filters.goal === "bulk" ? "Best of both" : "Most protein for your money"}</option>
                <option value="lean">Leanest</option>
                <option value="kcalPerUsd">Most calories for your money</option>
                <option value="protein">Protein in the pack</option>
                <option value="price">Lowest price</option>
                <option value="name">Name</option>
              </select>
            </label>
            <Link href="/cart" className="mt-4 inline-block font-semibold underline">
              Build a protein cart
            </Link>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function FoodCard({
  entry,
  rank,
  goal,
  href,
  movement,
}: {
  entry: RankedEntry;
  rank: number;
  goal: Goal;
  href: string;
  movement?: Movement;
}) {
  const badge =
    goal === "cut" && entry.proteinPer100kcal != null
      ? `${formatGrams(entry.proteinPer100kcal)} g protein / 100 kcal`
      : goal === "bulk" && entry.kcalPerUsd != null
        ? `${formatGrams(perLocal(entry.kcalPerUsd, entry))} kcal per ${unitLabel(entry.currency)}`
        : null;

  return (
    <li>
      <article className="border-2 border-ink bg-card shadow-[4px_4px_0_#141414]">
        <Link href={href} className="block px-3 py-3 sm:px-4">
          <div className="flex items-start gap-3">
            <span className="mt-1 flex w-8 shrink-0 items-center gap-1 font-mono text-sm text-muted">
              {rank < 4 ? <span className="bg-coral px-1 font-display text-base font-extrabold leading-none text-paper">!</span> : null}
              {String(rank).padStart(2, "0")}
            </span>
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
                {formatGrams(entry.proteinGrams)} g protein
              </p>
              {servingsCaption(entry) ? <p className="mt-1 text-sm">{servingsCaption(entry)}</p> : null}
              <p className="mt-1 font-mono text-xs uppercase tracking-wide text-muted">
                {entry.kcal == null ? "kcal not checked" : `${formatGrams(entry.kcal)} kcal`}
                {movement ? ` · ${formatMovement(movement)}` : ""}
              </p>
              {badge ? <p className="mt-2 inline-block bg-lime px-2 py-1 font-mono text-[11px] uppercase tracking-wide">{badge}</p> : null}
            </div>
            <div className={`shrink-0 px-2 py-1 text-right ${rank < 4 ? "bg-lime" : "bg-paper"}`}>
              <div className="font-mono text-2xl font-semibold leading-none">{formatProteinPerUsd(perLocal(entry.proteinPerUsd, entry))}</div>
              <div className="mt-1 font-mono text-[10px] uppercase tracking-wide">g / {unitLabel(entry.currency)}</div>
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
  );
}

function SponsoredPick({ entry, sponsorName }: { entry: RankedEntry; sponsorName: string }) {
  return (
    <li>
      <article className="border-2 border-ink bg-lime p-4 shadow-[4px_4px_0_#141414]">
        <p className="font-mono text-[11px] uppercase tracking-[0.16em]">Sponsored pick</p>
        <Link href={`/food/${entry.slug}`} className="mt-2 block">
          <h2 className="font-display text-xl font-bold leading-tight">{entry.name}</h2>
          <p className="mt-1 text-sm">{entry.store}</p>
          <p className="mt-3 font-mono text-4xl font-semibold leading-none">{formatProteinPerUsd(perLocal(entry.proteinPerUsd, entry))}</p>
          <p className="mt-1 font-mono text-[11px] uppercase tracking-wide">g protein per {unitLabel(entry.currency)}, from the board</p>
        </Link>
        <p className="mt-3 text-xs">
          Paid placement for {sponsorName}. The grams per {unitLabel(entry.currency)} are the checked board number, not a claim we wrote.
        </p>
      </article>
    </li>
  );
}
