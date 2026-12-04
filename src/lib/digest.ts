import { topByCategory } from "./categories";
import { formatGrams, formatMoney, formatProteinPerUsd, perLocal, siteUrl, unitLabel } from "./format";
import { weeklyMovement } from "./rank";
import { CATEGORY_LABEL, type FxRate, type RankedEntry, type Sponsor } from "./types";

export type PriceMove = {
  name: string;
  store: string;
  slug: string;
  before: string;
  after: string;
  percent: number;
};

export type Digest = {
  subject: string;
  preview: string;
  top: { line: string; href: string }[];
  categories: { line: string; href: string }[];
  moves: PriceMove[];
  meal: string;
  sponsorLine: string;
  sponsorHref: string | null;
};

const MEALS = [
  "Boil the eggs on Sunday, flake a can of tuna into cottage cheese for the lunch boxes, and keep yogurt for the nights you do not want a recipe.",
  "Split the chicken into four bags the night you buy it. Lentils in one pot, sardines on toast the next day, peanut butter when you are late.",
  "Skimmed milk, eggs, and whatever powder is actually near the top of the board. Breakfast for the week, no account required.",
  "Firm tofu, a tin of sardines, and the cheapest yogurt that still ranks. One pan, high protein, almost no thinking.",
];

function isoWeek(date: Date): number {
  const utc = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const day = utc.getUTCDay() || 7;
  utc.setUTCDate(utc.getUTCDate() + 4 - day);
  const yearStart = new Date(Date.UTC(utc.getUTCFullYear(), 0, 1));
  return Math.ceil(((utc.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
}

export function mealFor(date = new Date()): string {
  return MEALS[isoWeek(date) % MEALS.length] ?? MEALS[0];
}

export function priceMoves(entries: RankedEntry[]): PriceMove[] {
  const moves: PriceMove[] = [];
  for (const entry of entries) {
    if (entry.prices.length < 2) continue;
    const previous = entry.prices[entry.prices.length - 2];
    const latest = entry.prices[entry.prices.length - 1];
    if (!previous || !latest || previous.currency !== latest.currency || previous.priceLocal <= 0) continue;
    const percent = ((latest.priceLocal - previous.priceLocal) / previous.priceLocal) * 100;
    if (Math.abs(percent) < 1) continue;
    moves.push({
      name: entry.name,
      store: entry.store,
      slug: entry.slug,
      before: formatMoney(previous.priceLocal, previous.currency),
      after: formatMoney(latest.priceLocal, latest.currency),
      percent,
    });
  }
  moves.sort((a, b) => Math.abs(b.percent) - Math.abs(a.percent));
  return moves.slice(0, 3);
}

export function buildDigest(
  entries: RankedEntry[],
  sponsor: Sponsor | null,
  date = new Date(),
  rates: FxRate[] = [],
): Digest {
  const top = entries.slice(0, 5).map((entry, index) => ({
    line: `${index + 1}. ${entry.name} · ${entry.store} · ${formatProteinPerUsd(perLocal(entry.proteinPerUsd, entry))} g per ${unitLabel(entry.currency)} · ${formatGrams(entry.proteinGrams)} g for ${formatMoney(entry.priceLocal, entry.currency)}`,
    href: `${siteUrl()}/food/${entry.slug}`,
  }));
  const categories = topByCategory(entries).map(({ category, entry }) => ({
    line: `${CATEGORY_LABEL[category]}: ${entry.name} · ${entry.store} · ${formatProteinPerUsd(perLocal(entry.proteinPerUsd, entry))} g per ${unitLabel(entry.currency)}`,
    href: `${siteUrl()}/food/${entry.slug}`,
  }));
  const leader = entries[0];
  const drop = rates.length > 0 ? weeklyMovement(entries, rates, date.toISOString().slice(0, 10)).biggestDrop : null;
  const sponsorLine =
    sponsor?.newsletterLine ||
    (sponsor ? `Sponsored by ${sponsor.name}.` : "Sponsored by: this line is open. $25 a week.");
  return {
    subject: drop
      ? `ProTh!nk: ${drop.name} dropped ${formatMoney(Math.abs(drop.priceDeltaLocal), drop.currency)} this week`
      : leader
        ? `ProTh!nk: ${formatProteinPerUsd(perLocal(leader.proteinPerUsd, leader))} g of protein per ${unitLabel(leader.currency)}`
        : "ProTh!nk: this week's cheapest protein",
    preview: leader ? `${leader.name} at ${leader.store} is leading the board.` : "The weekly cheapest-protein board.",
    top,
    categories,
    moves: priceMoves(entries),
    meal: mealFor(date),
    sponsorLine,
    sponsorHref: sponsor ? `${siteUrl()}/go/${sponsor.slug}` : null,
  };
}
