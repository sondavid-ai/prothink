import { formatProteinPerUsd, perLocal, unitLabel } from "./format";
import type { RankedEntry } from "./types";

export function pairParam(slugA: string, slugB: string): string {
  const [a, b] = [slugA, slugB].sort();
  return `${a}-vs-${b}`;
}

/** Match a /vs/ path to two known foods. The longer slug wins if one name starts another. */
export function resolvePair(param: string, slugs: readonly string[]): [string, string] | null {
  const known = new Set(slugs);
  let best: [string, string] | null = null;
  let bestLength = -1;
  for (const slug of slugs) {
    const prefix = `${slug}-vs-`;
    if (!param.startsWith(prefix)) continue;
    const other = param.slice(prefix.length);
    if (!known.has(other) || other === slug) continue;
    if (slug.length <= bestLength) continue;
    bestLength = slug.length;
    best = slug < other ? [slug, other] : [other, slug];
  }
  return best;
}

export function localScore(entry: RankedEntry): number {
  return perLocal(entry.proteinPerUsd, entry);
}

export function describeWinner(aName: string, aScore: number, bName: string, bScore: number, unit: string): string {
  if (Math.abs(aScore - bScore) < 0.05) return `Tie on protein per ${unit}.`;
  const winner = aScore > bScore ? aName : bName;
  return `${winner} wins by ${formatProteinPerUsd(Math.abs(aScore - bScore))} g per ${unit}`;
}

export function winnerLine(a: RankedEntry, b: RankedEntry): string {
  return describeWinner(a.name, localScore(a), b.name, localScore(b), unitLabel(a.currency));
}

export function suggestMatchups(entry: RankedEntry, pool: readonly RankedEntry[], limit = 4): RankedEntry[] {
  return pool
    .filter((other) => other.slug !== entry.slug && other.country === entry.country)
    .sort(
      (left, right) =>
        Math.abs(left.proteinPerUsd - entry.proteinPerUsd) - Math.abs(right.proteinPerUsd - entry.proteinPerUsd) ||
        left.name.localeCompare(right.name),
    )
    .slice(0, limit);
}

/** A few headline matchups per country, not every combination. */
export function topPairs(entries: readonly RankedEntry[]): [RankedEntry, RankedEntry][] {
  const byCountry = new Map<string, RankedEntry[]>();
  for (const entry of entries) {
    const list = byCountry.get(entry.country) ?? [];
    list.push(entry);
    byCountry.set(entry.country, list);
  }
  const pairs: [RankedEntry, RankedEntry][] = [];
  for (const list of byCountry.values()) {
    const top = [...list].sort((a, b) => b.proteinPerUsd - a.proteinPerUsd).slice(0, 4);
    const indexes: [number, number][] = [
      [0, 1],
      [0, 2],
      [1, 2],
    ];
    for (const [left, right] of indexes) {
      const a = top[left];
      const b = top[right];
      if (a && b) pairs.push([a, b]);
    }
  }
  return pairs;
}
