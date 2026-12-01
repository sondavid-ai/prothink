import { NextResponse } from "next/server";
import { packageKcal, packageProtein } from "@/lib/barcode";
import { formatMoney, formatProteinPerUsd, perLocal, unitLabel } from "@/lib/format";
import { lookupOpenFoodFacts } from "@/lib/off";
import { getCatalog } from "@/lib/store";
import { COUNTRIES, type Country } from "@/lib/types";

export async function GET(request: Request, context: { params: Promise<{ code: string }> }) {
  const { code } = await context.params;
  const countryParam = new URL(request.url).searchParams.get("country");
  const country = (COUNTRIES as readonly string[]).includes(countryParam || "") ? (countryParam as Country) : null;
  const product = await lookupOpenFoodFacts(code);
  const board = country ? await boardMatch(code, country) : null;

  if (!product && !board) {
    return NextResponse.json({
      found: false,
      message: "That barcode isn't in Open Food Facts yet. Scan the nutrition label or type the details.",
    });
  }

  const nutrition = product ?? null;
  const hasProtein = Boolean(nutrition?.proteinPer100 || nutrition?.proteinPerServing || board);
  if (nutrition && !nutrition.proteinPer100 && !nutrition.proteinPerServing && !board) {
    return NextResponse.json({
      found: false,
      code: nutrition.code,
      name: nutrition.name,
      message: "We found this product, but the record has no protein. Scan the nutrition label or type the grams.",
    });
  }

  return NextResponse.json({
    found: true,
    hasProtein,
    product: nutrition
      ? {
          ...nutrition,
          proteinGrams: packageProtein(nutrition),
          kcal: packageKcal(nutrition),
        }
      : null,
    board,
  });
}

async function boardMatch(code: string, country: Country) {
  const catalog = await getCatalog();
  const inCountry = catalog.entries.filter((entry) => entry.country === country);
  const index = inCountry.findIndex((entry) => entry.barcode === code);
  const entry = index >= 0 ? inCountry[index] : null;
  if (!entry) return null;
  return {
    slug: entry.slug,
    name: entry.name,
    store: entry.store,
    rank: index + 1,
    price: formatMoney(entry.priceLocal, entry.currency),
    score: `${formatProteinPerUsd(perLocal(entry.proteinPerUsd, entry))} g per ${unitLabel(entry.currency)}`,
    proteinGrams: entry.proteinGrams,
    packageLabel: entry.packageLabel,
    packageGrams: entry.packageGrams,
    kcal: entry.kcal,
  };
}
