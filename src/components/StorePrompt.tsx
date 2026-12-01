"use client";

import { useState, useSyncExternalStore } from "react";
import { MY_STORES_EVENT, myStoresKey, parseMyStores, recordStoreChoices, writeMyStores } from "@/lib/my-stores";
import type { Country } from "@/lib/types";

function subscribe(onChange: () => void) {
  window.addEventListener(MY_STORES_EVENT, onChange);
  return () => window.removeEventListener(MY_STORES_EVENT, onChange);
}

export function useMyStores(country: Country) {
  const raw = useSyncExternalStore(
    subscribe,
    () => localStorage.getItem(myStoresKey(country)) ?? "missing",
    () => "pending",
  );
  const asked = raw !== "missing" && raw !== "pending";
  const stores = asked ? parseMyStores(raw) : [];
  return { asked, stores, pending: raw === "pending" };
}

export function StorePrompt({
  country,
  stores,
  open,
  onClose,
}: {
  country: Country;
  stores: string[];
  open: boolean;
  onClose: () => void;
}) {
  const saved = useMyStores(country);
  const [picked, setPicked] = useState<string[]>(saved.stores);

  if (!open) return null;

  function toggle(name: string) {
    setPicked((current) => (current.includes(name) ? current.filter((item) => item !== name) : [...current, name]));
  }

  function save() {
    writeMyStores(country, picked);
    recordStoreChoices(country, picked);
    onClose();
  }

  function skip() {
    writeMyStores(country, []);
    onClose();
  }

  return (
    <section className="mb-4 border-2 border-ink bg-card p-4 shadow-[4px_4px_0_#141414]">
      <h2 className="font-display text-2xl font-bold">Where do you shop?</h2>
      <p className="mt-1 text-sm text-muted">Pick every chain you actually use. Skip if you would rather see the whole board.</p>
      <div className="mt-3 flex flex-wrap gap-2">
        {stores.map((name) => {
          const on = picked.includes(name);
          return (
            <button
              key={name}
              type="button"
              aria-pressed={on}
              onClick={() => toggle(name)}
              className={`border-2 border-ink px-3 py-2 text-sm font-medium ${on ? "bg-ink text-lime" : "bg-paper"}`}
            >
              {name}
            </button>
          );
        })}
      </div>
      <div className="mt-4 flex gap-2">
        <button type="button" onClick={save} className="border-2 border-ink bg-lime px-3 py-2 text-sm font-semibold">
          Save
        </button>
        <button type="button" onClick={skip} className="border-2 border-ink bg-paper px-3 py-2 text-sm font-semibold">
          Skip
        </button>
      </div>
    </section>
  );
}
