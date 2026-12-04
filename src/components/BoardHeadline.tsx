"use client";

import { useEffect, useState } from "react";
import { unitLabel } from "@/lib/format";
import { LOCATION_EVENT, type LocationChoice } from "@/lib/location";
import { USUAL_CURRENCY, type Country } from "@/lib/types";

export function BoardHeadline({ country }: { country: Country }) {
  const [current, setCurrent] = useState(country);

  useEffect(() => {
    function onLocation(event: Event) {
      const detail = (event as CustomEvent<LocationChoice>).detail;
      if (detail) setCurrent(detail.country);
    }
    window.addEventListener(LOCATION_EVENT, onLocation);
    return () => window.removeEventListener(LOCATION_EVENT, onLocation);
  }, []);

  const unit = unitLabel(USUAL_CURRENCY[current]);

  return (
    <>
      <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-muted">Grams of protein per {unit}</p>
      <h1 className="mt-1 max-w-xl font-display text-3xl font-extrabold leading-none sm:text-5xl">
        Most gains per {unit}. Checked shelf prices, no vibes.
      </h1>
    </>
  );
}
