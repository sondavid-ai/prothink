import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { ShareButton } from "@/components/ShareButton";
import { localScore, pairParam, resolvePair, winnerLine } from "@/lib/compare";
import { formatGrams, formatMoney, formatProteinPerUsd, unitLabel } from "@/lib/format";
import { getCatalog, recordPageview } from "@/lib/store";
import type { RankedEntry } from "@/lib/types";

export const instant = false;

export async function generateMetadata({ params }: { params: Promise<{ pair: string }> }): Promise<Metadata> {
  const { pair } = await params;
  const catalog = await getCatalog();
  const slugs = resolvePair(
    pair,
    catalog.entries.map((entry) => entry.slug),
  );
  if (!slugs) return { title: "Compare" };
  const [left, right] = slugs.map((slug) => catalog.entries.find((entry) => entry.slug === slug));
  if (!left || !right || left.country !== right.country) return { title: "Compare" };
  const unit = unitLabel(left.currency);
  const title = `${left.name} vs ${right.name} protein per ${unit}`;
  const description = winnerLine(left, right);
  return {
    title,
    description,
    openGraph: {
      title,
      description,
      images: [{ url: `/vs/${pair}/opengraph-image`, width: 1200, height: 630 }],
    },
  };
}

export default async function VersusPage({ params }: { params: Promise<{ pair: string }> }) {
  await connection();
  const { pair } = await params;
  const catalog = await getCatalog();
  const slugs = resolvePair(
    pair,
    catalog.entries.map((entry) => entry.slug),
  );
  if (!slugs) notFound();
  const left = catalog.entries.find((entry) => entry.slug === slugs[0]);
  const right = catalog.entries.find((entry) => entry.slug === slugs[1]);
  if (!left || !right || left.country !== right.country) notFound();
  const canonical = pairParam(left.slug, right.slug);
  if (pair !== canonical) redirect(`/vs/${canonical}`);
  await recordPageview(`/vs/${canonical}`);
  const unit = unitLabel(left.currency);
  const line = winnerLine(left, right);

  return (
    <article>
      <Link href={`/?country=${left.country}`} className="font-mono text-xs uppercase tracking-wide text-muted">
        ← Back to the board
      </Link>
      <div className="mt-4 flex items-start justify-between gap-3">
        <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-muted">
          {left.name} vs {right.name} protein per {unit}
        </p>
        <ShareButton title={`${left.name} vs ${right.name}`} text={line} />
      </div>
      <h1 className="mt-2 font-display text-4xl font-extrabold leading-none sm:text-5xl">{line}</h1>
      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        <FoodSide entry={left} unit={unit} />
        <FoodSide entry={right} unit={unit} />
      </div>
    </article>
  );
}

function FoodSide({ entry, unit }: { entry: RankedEntry; unit: string }) {
  return (
    <section className="border-2 border-ink bg-card p-4">
      <p className="font-mono text-[11px] uppercase tracking-wide text-muted">{entry.store}</p>
      <h2 className="mt-1 font-display text-2xl font-bold leading-tight">
        <Link href={`/food/${entry.slug}`} className="underline">
          {entry.name}
        </Link>
      </h2>
      <p className="mt-3 font-mono text-4xl font-semibold leading-none">{formatProteinPerUsd(localScore(entry))}</p>
      <p className="mt-1 font-mono text-[11px] uppercase tracking-wide">g protein per {unit}</p>
      <p className="mt-3 text-sm">
        {formatMoney(entry.priceLocal, entry.currency)} · {formatGrams(entry.proteinGrams)} g protein
      </p>
      <p className="mt-2 font-mono text-xs uppercase tracking-wide text-muted">
        {entry.proteinPer100kcal == null ? "kcal not checked" : `${formatGrams(entry.proteinPer100kcal)} g protein / 100 kcal`}
      </p>
    </section>
  );
}
