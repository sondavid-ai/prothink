"use client";

import { useState, type FormEvent } from "react";

export function InquiryForm() {
  const [status, setStatus] = useState<"idle" | "saving" | "done" | "error">("idle");
  const [message, setMessage] = useState("");

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    setStatus("saving");
    const response = await fetch("/api/inquiries", { method: "POST", body: new FormData(form) });
    const body = (await response.json().catch(() => ({}))) as { message?: string; error?: string };
    if (!response.ok) {
      setStatus("error");
      setMessage(body.error || "Could not send that.");
      return;
    }
    setStatus("done");
    setMessage(body.message || "Got it. We'll write back.");
    form.reset();
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <label className="block text-sm font-medium">
        Name
        <input name="name" required className="mt-1 w-full border-2 border-ink bg-card px-3 py-3" />
      </label>
      <label className="block text-sm font-medium">
        Email
        <input name="email" type="email" required className="mt-1 w-full border-2 border-ink bg-card px-3 py-3" />
      </label>
      <label className="block text-sm font-medium">
        Company
        <input name="company" className="mt-1 w-full border-2 border-ink bg-card px-3 py-3" />
      </label>
      <label className="block text-sm font-medium">
        What do you want to sponsor?
        <textarea name="message" required rows={5} className="mt-1 w-full border-2 border-ink bg-card px-3 py-3" />
      </label>
      <label className="hp" aria-hidden="true">
        Company website
        <input name="company_url" tabIndex={-1} autoComplete="off" />
      </label>
      <button type="submit" disabled={status === "saving"} className="border-2 border-ink bg-ink px-4 py-3 font-semibold text-lime disabled:opacity-60">
        {status === "saving" ? "Sending" : "Get in touch"}
      </button>
      {message ? <p className={status === "error" ? "text-sm text-coral" : "text-sm"}>{message}</p> : null}
    </form>
  );
}
