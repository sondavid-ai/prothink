"use client";

import { useState, type FormEvent } from "react";
import { CATEGORY_LABEL, COUNTRY_LABEL, USUAL_CURRENCY, type Category, type Country } from "@/lib/types";

export function SubmitForm({ defaultStore = "" }: { defaultStore?: string }) {
  const [country, setCountry] = useState<Country>("US");
  const [status, setStatus] = useState<"idle" | "saving" | "done" | "error">("idle");
  const [message, setMessage] = useState("");

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    setStatus("saving");
    const response = await fetch("/api/submit", { method: "POST", body: new FormData(form) });
    const body = (await response.json().catch(() => ({}))) as { message?: string; error?: string };
    if (!response.ok) {
      setStatus("error");
      setMessage(body.error || "Could not save that.");
      return;
    }
    setStatus("done");
    setMessage(body.message || "Sent to the review queue.");
    form.reset();
    setCountry("US");
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <Field label="Food" name="name" required placeholder="Great Value cottage cheese" />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Store" name="store" required placeholder="Walmart" defaultValue={defaultStore} />
        <label className="block text-sm font-medium">
          Country
          <select
            name="country"
            value={country}
            onChange={(event) => setCountry(event.target.value as Country)}
            className="mt-1 w-full border-2 border-ink bg-card px-3 py-3"
          >
            {(Object.keys(COUNTRY_LABEL) as Country[]).map((code) => (
              <option key={code} value={code}>
                {COUNTRY_LABEL[code]}
              </option>
            ))}
          </select>
        </label>
      </div>
      <label className="block text-sm font-medium">
        Category
        <select name="category" required className="mt-1 w-full border-2 border-ink bg-card px-3 py-3" defaultValue="poultry">
          {(Object.keys(CATEGORY_LABEL) as Category[]).map((category) => (
            <option key={category} value={category}>
              {CATEGORY_LABEL[category]}
            </option>
          ))}
        </select>
      </label>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Package size" name="packageLabel" required placeholder="500 g" />
        <Field label="Package grams (optional)" name="packageGrams" type="number" step="0.01" placeholder="500" />
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Price" name="priceLocal" type="number" step="0.01" required placeholder="1.67" />
        <label className="block text-sm font-medium">
          Currency
          <select name="currency" key={country} defaultValue={USUAL_CURRENCY[country]} className="mt-1 w-full border-2 border-ink bg-card px-3 py-3">
            <option value="USD">USD</option>
            <option value="GBP">GBP</option>
            <option value="CAD">CAD</option>
            <option value="PHP">PHP</option>
          </select>
        </label>
        <Field label="Protein per package (g)" name="proteinGrams" type="number" step="0.01" required placeholder="72" />
        <Field label="Calories in the package (optional)" name="kcal" type="number" step="0.01" placeholder="Leave blank if the label was not checked" />
      </div>
      <Field label="Receipt, photo, or product link" name="sourceUrl" type="url" required placeholder="https://" />
      <Field label="Your email (optional)" name="email" type="email" placeholder="you@email.com" />
      <label className="hp" aria-hidden="true">
        Company website
        <input name="company_url" tabIndex={-1} autoComplete="off" />
      </label>
      <button type="submit" disabled={status === "saving"} className="border-2 border-ink bg-lime px-4 py-3 font-semibold disabled:opacity-60">
        {status === "saving" ? "Sending" : "Send for review"}
      </button>
      {message ? <p className={status === "error" ? "text-sm text-coral" : "text-sm"}>{message}</p> : null}
      <p className="text-sm text-muted">This does not go live. A reviewer checks the label and the price first.</p>
    </form>
  );
}

function Field({
  label,
  name,
  type = "text",
  required,
  placeholder,
  step,
  defaultValue,
}: {
  label: string;
  name: string;
  type?: string;
  required?: boolean;
  placeholder?: string;
  step?: string;
  defaultValue?: string;
}) {
  return (
    <label className="block text-sm font-medium">
      {label}
      <input
        name={name}
        type={type}
        required={required}
        placeholder={placeholder}
        step={step}
        defaultValue={defaultValue}
        min={type === "number" ? "0" : undefined}
        className="mt-1 w-full border-2 border-ink bg-card px-3 py-3 font-normal"
      />
    </label>
  );
}
