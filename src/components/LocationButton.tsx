"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { LOCATION_EVENT, writeLocation, type LocationChoice } from "@/lib/location";
import { recordStoreChoices, writeMyStores } from "@/lib/my-stores";
import { useMyStores } from "@/components/StorePrompt";
import { COUNTRY_LABEL, type Country } from "@/lib/types";

const FLAGS: Record<Country, string> = {
  US: "🇺🇸",
  UK: "🇬🇧",
  CA: "🇨🇦",
  PH: "🇵🇭",
};

export function LocationButton({
  country: initialCountry,
  store: initialStore,
  storesByCountry,
}: {
  country: Country;
  store: string;
  storesByCountry: Record<Country, string[]>;
}) {
  const [country, setCountry] = useState(initialCountry);
  const [store, setStore] = useState(initialStore);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    function onLocation(event: Event) {
      const detail = (event as CustomEvent<LocationChoice>).detail;
      if (!detail) return;
      setCountry(detail.country);
      setStore(detail.store);
    }
    window.addEventListener(LOCATION_EVENT, onLocation);
    return () => window.removeEventListener(LOCATION_EVENT, onLocation);
  }, []);

  function chooseCountry(next: Country) {
    const nextStore = storesByCountry[next].includes(store) ? store : "";
    setCountry(next);
    setStore(nextStore);
    writeLocation(next, nextStore);
  }

  function chooseStore(next: string) {
    setStore(next);
    writeLocation(country, next);
  }

  const stores = storesByCountry[country];
  const mine = useMyStores(country);

  function toggleMine(name: string) {
    const next = mine.stores.includes(name) ? mine.stores.filter((item) => item !== name) : [...mine.stores, name];
    const added = next.filter((item) => !mine.stores.includes(item));
    writeMyStores(country, next);
    recordStoreChoices(country, added);
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex max-w-full items-center gap-1 border-2 border-ink bg-card px-2.5 py-1.5 text-left text-sm font-semibold"
        aria-haspopup="dialog"
        aria-expanded={open}
      >
        <span aria-hidden="true">📍</span>
        <span className="truncate">{COUNTRY_LABEL[country]}</span>
        <span aria-hidden="true">▾</span>
      </button>
      {open
        ? createPortal(
        <div className="fixed inset-0 z-40 flex items-end bg-ink/40" onClick={() => setOpen(false)}>
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="location-title"
            className="max-h-[85vh] w-full overflow-auto border-t-2 border-ink bg-paper p-4"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3">
              <h2 id="location-title" className="font-display text-2xl font-bold">
                Location
              </h2>
              <button type="button" onClick={() => setOpen(false)} className="border-2 border-ink bg-lime px-3 py-2 text-sm font-semibold">
                Done
              </button>
            </div>
            <p className="mt-4 font-mono text-[11px] uppercase tracking-wide text-muted">Country</p>
            <div className="mt-2 grid grid-cols-2 gap-2">
              {(Object.keys(FLAGS) as Country[]).map((code) => (
                <button
                  key={code}
                  type="button"
                  aria-pressed={country === code}
                  onClick={() => chooseCountry(code)}
                  className={`border-2 border-ink px-3 py-3 text-left text-sm font-semibold ${country === code ? "bg-ink text-lime" : "bg-card"}`}
                >
                  {FLAGS[code]} {COUNTRY_LABEL[code]}
                </button>
              ))}
            </div>
            <p className="mt-4 font-mono text-[11px] uppercase tracking-wide text-muted">My stores</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {stores.map((name) => {
                const on = mine.stores.includes(name);
                return (
                  <button
                    key={name}
                    type="button"
                    aria-pressed={on}
                    onClick={() => toggleMine(name)}
                    className={`border-2 border-ink px-3 py-2 text-sm font-medium ${on ? "bg-ink text-lime" : "bg-card"}`}
                  >
                    {name}
                  </button>
                );
              })}
            </div>
            <p className="mt-4 font-mono text-[11px] uppercase tracking-wide text-muted">Store</p>
            <div className="mt-2 flex flex-wrap gap-2">
              <button
                type="button"
                aria-pressed={!store}
                onClick={() => chooseStore("")}
                className={`border-2 border-ink px-3 py-2 text-sm font-medium ${store ? "bg-card" : "bg-ink text-lime"}`}
              >
                All stores
              </button>
              {stores.map((name) => (
                <button
                  key={name}
                  type="button"
                  aria-pressed={store === name}
                  onClick={() => chooseStore(name)}
                  className={`border-2 border-ink px-3 py-2 text-sm font-medium ${store === name ? "bg-ink text-lime" : "bg-card"}`}
                >
                  {name}
                </button>
              ))}
            </div>
          </div>
        </div>,
        document.body,
      )
        : null}
    </>
  );
}
