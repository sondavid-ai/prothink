"use client";

import { useSyncExternalStore } from "react";
import type { Sponsor } from "@/lib/types";

function subscribe(onStoreChange: () => void) {
  window.addEventListener("prothink-sponsor", onStoreChange);
  return () => window.removeEventListener("prothink-sponsor", onStoreChange);
}

export function SponsorBar({ sponsor }: { sponsor: Sponsor }) {
  const key = `prothink-sponsor-closed:${sponsor.slug}:${sponsor.weekStart}`;
  const dismissed = useSyncExternalStore(
    subscribe,
    () => window.localStorage.getItem(key) === "1",
    () => false,
  );
  if (dismissed) return null;

  return (
    <div className="border-b-2 border-ink bg-ink text-paper">
      <div className="mx-auto flex max-w-5xl items-center gap-3 px-4 py-2.5">
        <a href={`/go/${sponsor.slug}`} className="min-w-0 flex-1 text-sm font-medium leading-snug text-lime">
          <span className="mr-2 font-mono text-[10px] uppercase tracking-[0.16em] text-paper">Sponsor</span>
          {sponsor.barText}
        </a>
        <button
          type="button"
          aria-label="Dismiss sponsor"
          className="shrink-0 border border-paper/40 px-2 py-1 font-mono text-xs text-paper"
          onClick={() => {
            window.localStorage.setItem(key, "1");
            window.dispatchEvent(new Event("prothink-sponsor"));
          }}
        >
          Close
        </button>
      </div>
    </div>
  );
}
