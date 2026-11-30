"use client";

import { useState } from "react";
import { formatDate } from "@/lib/format";

export function HowWeCalculate({ fxAsOf }: { fxAsOf: string }) {
  const [open, setOpen] = useState(false);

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
              Protein per dollar is the grams of protein on the package, divided by the shelf price converted to US dollars.
            </p>
            <p className="mt-2 text-sm leading-relaxed">
              USD uses the FX table from {formatDate(fxAsOf)}, not a live rate. A missing label stays blank. We do not invent a price, a gram, or a calorie.
            </p>
            <p className="mt-2 text-sm leading-relaxed">
              Cutting keeps foods with at least 10 g of protein per 100 kcal, ranked by protein per dollar. Bulking blends protein per dollar with calories per dollar. Foods whose calories were not checked stay off both of those lists.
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
