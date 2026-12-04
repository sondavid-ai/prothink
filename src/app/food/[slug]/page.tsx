import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import type { Metadata } from "next";
import { ComparePicker } from "@/components/ComparePicker";
import { PriceChart } from "@/components/PriceChart";
import { ShareButton } from "@/components/ShareButton";
import { pairParam, suggestMatchups } from "@/lib/compare";
import { formatDate, formatGrams, formatMoney, formatProteinPerUsd, perLocal, unitLabel } from "@/lib/format";
import { servingsCaption } from "@/lib/servings";
import { applyGoal } from "@/lib/rank";
import { getCatalog, recordPageview } from "@/lib/store";
import { CATEGORY_LABEL, COUNTRY_LABEL, type Goal } from "@/lib/types";

export const instant = false;

function goalFrom(value: string | string[] | undefined): Goal {
  const goal = Array.isArray(value) ? value[0] : value;
  return goal === "cut" || goal === "bulk" ? goal : "all";
}

export async function generateMetadata({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}): Promise<Metadata> {
  const { slug } = await params;
  const query = await searchParams;
  const food = (await getCatalog()).entries.find((entry) => entry.slug === slug);
  if (!food) return { title: "Food" };
  const goal = goalFrom(query.goal);
  const description = `${formatProteinPerUsd(perLocal(food.proteinPerUsd, food))} g of protein per ${unitLabel(food.currency)} at ${food.store}. ${food.packageLabel}, ${formatMoney(food.priceLocal, food.currency)}, ${formatGrams(food.proteinGrams)} g protein.`;
  return {
    title: food.name,
    description,
    openGraph: {
      title: food.name,
      description,
      images: [{ url: `/food/${slug}/opengraph-image/${goal}`, width: 1080, height: 1920 }],
    },
  };
}

export default async function FoodPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await connection();
  const { slug } = await params;
  const query = await searchParams;
  const catalog = await getCatalog();
  const food = catalog.entries.find((entry) => entry.slug === slug);
  if (!food) notFound();
  await recordPageview(`/food/${food.slug}`);
  const goal = goalFrom(query.goal);
  const ranked = applyGoal(catalog.entries, goal, "proteinPerUsd").rows;
  const place = ranked.findIndex((entry) => entry.slug === food.slug);
  const goalBadge =
    goal === "cut" && food.proteinPer100kcal != null
      ? `${formatGrams(food.proteinPer100kcal)} g protein / 100 kcal`
      : goal === "bulk" && food.kcalPerUsd != null
        ? `${formatGrams(perLocal(food.kcalPerUsd, food))} kcal per ${unitLabel(food.currency)}`
        : null;

  return (
    <article>
      <Link href={goal === "all" ? "/" : `/?goal=${goal}`} className="font-mono text-xs uppercase tracking-wide text-muted">
        ← Back to the board
      </Link>
      <div className="mt-4 flex items-start justify-between gap-3">
        <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-muted">
          {place >= 0 ? `#${place + 1} · ` : ""}
          {food.store} · {COUNTRY_LABEL[food.country]} · {CATEGORY_LABEL[food.category]}
        </p>
        <ShareButton
          title={`${food.name} on ProTh!nk`}
          text={`${formatProteinPerUsd(perLocal(food.proteinPerUsd, food))} g of protein per ${unitLabel(food.currency)} at ${food.store}.`}
        />
      </div>
      <h1 className="mt-2 font-display text-4xl font-extrabold leading-none sm:text-5xl">{food.name}</h1>
      <div className="mt-5 inline-block bg-lime px-3 py-2">
        <div className="font-mono text-4xl font-semibold leading-none">{formatProteinPerUsd(perLocal(food.proteinPerUsd, food))}</div>
        <div className="mt-1 font-mono text-xs uppercase tracking-wide">grams of protein per {unitLabel(food.currency)}</div>
      </div>
      {servingsCaption(food) ? <p className="mt-3 text-sm">{servingsCaption(food)}</p> : null}
      {goalBadge ? <p className="mt-3 inline-block border-2 border-ink bg-card px-2 py-1 font-mono text-xs uppercase tracking-wide">{goalBadge}</p> : null}
      <dl className="mt-6 grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Stat label="Package" value={food.packageLabel} />
        <Stat label="Shelf price" value={formatMoney(food.priceLocal, food.currency)} />
        <Stat label="In USD" value={formatMoney(food.priceUsd, "USD")} />
        <Stat label="Protein" value={`${formatGrams(food.proteinGrams)} g`} />
        <Stat label="Calories" value={food.kcal == null ? "kcal not checked" : `${formatGrams(food.kcal)} kcal`} />
        <Stat
          label="Protein / 100 kcal"
          value={food.proteinPer100kcal == null ? "kcal not checked" : `${formatGrams(food.proteinPer100kcal)} g`}
        />
        <Stat
          label={`kcal per ${unitLabel(food.currency)}`}
          value={food.kcalPerUsd == null ? "kcal not checked" : formatGrams(perLocal(food.kcalPerUsd, food))}
        />
      </dl>
      <p className="mt-4 text-sm text-muted">Checked {formatDate(food.lastChecked)}.</p>
      <section className="mt-6">
        <h2 className="font-display text-xl font-bold">Compare</h2>
        {catalog.entries.some((entry) => entry.country === food.country && entry.slug !== food.slug) ? (
          <ComparePicker
            slug={food.slug}
            foods={catalog.entries
              .filter((entry) => entry.country === food.country && entry.slug !== food.slug)
              .map((entry) => ({ slug: entry.slug, name: entry.name, store: entry.store }))}
          />
        ) : null}
        <ul className="mt-3 space-y-2 text-sm">
          {suggestMatchups(food, catalog.entries).map((other) => (
            <li key={other.slug}>
              <Link href={`/vs/${pairParam(food.slug, other.slug)}`} className="font-semibold underline">
                {food.name} vs {other.name}
              </Link>
            </li>
          ))}
        </ul>
      </section>
      <div className="mt-6">
        <PriceChart prices={food.prices} currency={food.currency} />
      </div>
      <section className="mt-6 border-2 border-ink bg-card p-4">
        <h2 className="font-display text-xl font-bold">Where the number comes from</h2>
        <p className="mt-2 text-sm leading-relaxed">{food.notes}</p>
        <a href={food.sourceUrl} target="_blank" rel="noreferrer" className="mt-4 inline-block font-semibold underline">
          Open the source
        </a>
      </section>
      {food.prices.length > 1 ? (
        <section className="mt-6">
          <h2 className="font-display text-xl font-bold">Sources</h2>
          <ul className="mt-2 space-y-2 text-sm">
            {food.prices.map((price) => (
              <li key={`${price.checkedOn}-${price.sourceUrl}`}>
                <a href={price.sourceUrl} className="underline" target="_blank" rel="noreferrer">
                  {formatDate(price.checkedOn)} · {formatMoney(price.priceLocal, price.currency)}
                </a>
                {price.note ? <span className="text-muted"> — {price.note}</span> : null}
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </article>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="border-2 border-ink bg-card px-3 py-3">
      <dt className="font-mono text-[10px] uppercase tracking-wide text-muted">{label}</dt>
      <dd className="mt-1 text-sm font-semibold">{value}</dd>
    </div>
  );
}
