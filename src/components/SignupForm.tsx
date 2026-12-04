"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";

export function SignupForm({
  compact = false,
  id = "signup-email",
  lead,
  button = "Get the Monday letter",
  proof = null,
  searchQuery = "",
}: {
  compact?: boolean;
  id?: string;
  lead?: string;
  button?: string;
  proof?: number | null;
  searchQuery?: string;
}) {
  const [status, setStatus] = useState<"idle" | "saving" | "done" | "error">("idle");
  const [message, setMessage] = useState("");
  const showProof = proof != null && proof >= 100;

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    setStatus("saving");
    setMessage("");
    const response = await fetch("/api/signup", { method: "POST", body: data });
    const body = (await response.json().catch(() => ({}))) as { message?: string; error?: string };
    if (!response.ok) {
      setStatus("error");
      setMessage(body.error || "Could not sign you up.");
      return;
    }
    setStatus("done");
    setMessage(body.message || "You're on the list.");
    form.reset();
  }

  return (
    <form onSubmit={onSubmit} className={compact ? "flex flex-col gap-2" : "flex flex-col gap-3"}>
      <label className="sr-only" htmlFor={id}>
        Email
      </label>
      {searchQuery ? <input type="hidden" name="search_query" value={searchQuery} /> : null}
      <div className="flex flex-col gap-2 sm:flex-row">
        <input
          id={id}
          name="email"
          type="email"
          required
          autoComplete="email"
          placeholder="you@email.com"
          className="min-w-0 flex-1 border-2 border-ink bg-card px-3 py-3 text-base"
        />
        <button
          type="submit"
          disabled={status === "saving"}
          className="border-2 border-ink bg-lime px-4 py-3 font-semibold text-ink disabled:opacity-60"
        >
          {status === "saving" ? "Sending" : button}
        </button>
      </div>
      <label className="hp" aria-hidden="true">
        Company website
        <input name="company_url" tabIndex={-1} autoComplete="off" />
      </label>
      {message ? (
        <p className={status === "error" ? "text-sm text-coral" : "text-sm"} role="status">
          {message}
        </p>
      ) : (
        <>
          {lead === undefined ? (
            <p className="text-sm text-muted">Top 5 foods, price moves, one meal idea. Unsubscribe any time.</p>
          ) : lead ? (
            <p className="text-sm text-muted">{lead}</p>
          ) : null}
          {showProof ? (
            <p className="font-mono text-xs uppercase tracking-wide">{proof.toLocaleString("en-US")} people already get it.</p>
          ) : null}
        </>
      )}
      <p className="text-sm">
        <Link href="/issue/latest" className="font-semibold underline">
          See an example
        </Link>
      </p>
    </form>
  );
}
