"use client";

import { useEffect, useState } from "react";
import { formatDate, unitLabel } from "@/lib/format";
import { LOCATION_EVENT, type LocationChoice } from "@/lib/location";
import { USUAL_CURRENCY, type Country } from "@/lib/types";

export type CalcExample = {
  name: string;
  store: string;
  protein: string;
  price: string;
  score: string;
  unit: string;
};

export function HowWeCalculate({
  fxAsOf,
  country,
  examples,
}: {
  fxAsOf: string;
  country: Country;
  examples: Record<Country, CalcExample | null>;
}) {
  const [open, setOpen] = useState(false);
  const [current, setCurrent] = useState(country);

  useEffect(() => {
    function onLocation(event: Event) {
      const detail = (event as CustomEvent<LocationChoice>).detail;
      if (detail) setCurrent(detail.country);
    }
    window.addEventListener(LOCATION_EVENT, onLocation);
    return () => window.removeEventListener(LOCATION_EVENT, onLocation);
  }, []);

  const example = examples[current];
  const unit = example?.unit ?? unitLabel(USUAL_CURRENCY[current]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="font-mono text-xs uppercase tracking-wide underline"
      >
        ⓘ How we calculate
      </button>
      {open ? (
        <div
          className="fixed inset-0 z-40 flex items-end bg-ink/40 sm:items-center sm:justify-center"
          onClick={() => setOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="how-title"
            className="max-h-[85vh] w-full overflow-auto border-2 border-ink bg-card p-4 sm:max-w-md"
            onClick={(event) => event.stopPropagation()}
          >
            <h2 id="how-title" className="font-display text-2xl font-bold">
              How we calculate
            </h2>
            <p className="mt-3 text-sm leading-relaxed">
              The number on the card is the grams of protein in the whole pack, divided by the shelf price, then shown per {unit}.
            </p>
            {example ? (
              <p className="mt-2 text-sm leading-relaxed">
                {example.name} at {example.store}: {example.protein} g of protein for {example.price} is {example.score} g per {example.unit}.
              </p>
            ) : (
              <p className="mt-2 text-sm leading-relaxed">This country has no checked food yet, so there is no example to show.</p>
            )}
            <p className="mt-2 text-sm leading-relaxed">
              The FX table from {formatDate(fxAsOf)} only lines the countries up behind the scenes. The card uses the shelf price in that country. A missing label stays blank. We do not invent a price, a gram, or a calorie.
            </p>
            <p className="mt-2 text-sm leading-relaxed">
              Cutting keeps foods with at least 10 g of protein per 100 kcal, ranked by protein per {unit}. Bulking blends protein per {unit} with calories per {unit}. Foods whose calories were not checked stay off both of those lists.
            </p>
            <button type="button" onClick={() => setOpen(false)} className="mt-4 border-2 border-ink bg-lime px-3 py-2 font-semibold">
              Close
            </button>
          </div>
        </div>
      ) : null}
    </>
  );
}
