import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import type { Metadata } from "next";
import { PriceChart } from "@/components/PriceChart";
import { formatDate, formatGrams, formatMoney, formatProteinPerUsd } from "@/lib/format";
import { getFood, recordPageview } from "@/lib/store";
import { CATEGORY_LABEL, COUNTRY_LABEL } from "@/lib/types";

export const instant = false;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const food = await getFood(slug);
  if (!food) return { title: "Food" };
  const description = `${formatProteinPerUsd(food.proteinPerUsd)} g of protein per US dollar at ${food.store}. ${food.packageLabel}, ${formatMoney(food.priceLocal, food.currency)}, ${formatGrams(food.proteinGrams)} g protein.`;
  return { title: food.name, description, openGraph: { title: food.name, description } };
}

export default async function FoodPage({ params }: { params: Promise<{ slug: string }> }) {
  await connection();
  const { slug } = await params;
  const food = await getFood(slug);
  if (!food) notFound();
  await recordPageview(`/food/${food.slug}`);

  return (
    <article>
      <Link href="/" className="font-mono text-xs uppercase tracking-wide text-muted">
        ← Back to the board
      </Link>
      <p className="mt-4 font-mono text-[11px] uppercase tracking-[0.16em] text-muted">
        {food.store} · {COUNTRY_LABEL[food.country]} · {CATEGORY_LABEL[food.category]}
      </p>
      <h1 className="mt-2 font-display text-4xl font-extrabold leading-none sm:text-5xl">{food.name}</h1>
      <div className="mt-5 inline-block bg-lime px-3 py-2">
        <div className="font-mono text-4xl font-semibold leading-none">{formatProteinPerUsd(food.proteinPerUsd)}</div>
        <div className="mt-1 font-mono text-xs uppercase tracking-wide">grams of protein per $1</div>
      </div>
      <dl className="mt-6 grid grid-cols-2 gap-px border-2 border-ink bg-ink sm:grid-cols-4">
        <Stat label="Package" value={food.packageLabel} />
        <Stat label="Shelf price" value={formatMoney(food.priceLocal, food.currency)} />
        <Stat label="In USD" value={formatMoney(food.priceUsd, "USD")} />
        <Stat label="Protein" value={`${formatGrams(food.proteinGrams)} g`} />
      </dl>
      <p className="mt-4 text-sm text-muted">
        Checked {formatDate(food.lastChecked)}. The USD figure uses the stored exchange rate, not a live quote.
      </p>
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
    <div className="bg-card px-3 py-3">
      <dt className="font-mono text-[10px] uppercase tracking-wide text-muted">{label}</dt>
      <dd className="mt-1 text-sm font-semibold">{value}</dd>
    </div>
  );
}
