"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { pairParam } from "@/lib/compare";

export function ComparePicker({
  slug,
  foods,
}: {
  slug: string;
  foods: { slug: string; name: string; store: string }[];
}) {
  const router = useRouter();
  const [other, setOther] = useState(foods[0]?.slug ?? "");

  return (
    <form
      className="mt-4 flex flex-col gap-2 sm:flex-row"
      onSubmit={(event) => {
        event.preventDefault();
        if (!other || other === slug) return;
        router.push(`/vs/${pairParam(slug, other)}`);
      }}
    >
      <label className="sr-only" htmlFor="compare-with">
        Compare with
      </label>
      <select
        id="compare-with"
        value={other}
        onChange={(event) => setOther(event.target.value)}
        className="min-w-0 flex-1 border-2 border-ink bg-card px-3 py-3"
      >
        {foods.map((food) => (
          <option key={food.slug} value={food.slug}>
            {food.name} · {food.store}
          </option>
        ))}
      </select>
      <button type="submit" className="border-2 border-ink bg-lime px-4 py-3 font-semibold">
        Compare
      </button>
    </form>
  );
}
