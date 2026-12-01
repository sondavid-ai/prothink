"use client";

import { useState, type FormEvent } from "react";
import { scanFiles } from "@/lib/scan-ocr";
import type { ShelfParse } from "@/lib/scan-parse";
import { CATEGORY_LABEL, COUNTRY_LABEL, USUAL_CURRENCY, type Category, type Country, type Currency } from "@/lib/types";

export function SubmitForm({ defaultStore = "" }: { defaultStore?: string }) {
  const [country, setCountry] = useState<Country>("US");
  const [currency, setCurrency] = useState<Currency>("USD");
  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [packageLabel, setPackageLabel] = useState("");
  const [packageGrams, setPackageGrams] = useState("");
  const [protein, setProtein] = useState("");
  const [kcal, setKcal] = useState("");
  const [low, setLow] = useState<Set<string>>(new Set());
  const [scanned, setScanned] = useState(false);
  const [busy, setBusy] = useState("");
  const [scanNote, setScanNote] = useState("");
  const [priceFile, setPriceFile] = useState<File | null>(null);
  const [labelFile, setLabelFile] = useState<File | null>(null);
  const [status, setStatus] = useState<"idle" | "saving" | "done" | "error">("idle");
  const [message, setMessage] = useState("");

  async function onScan(kind: "price" | "label", file: File | null) {
    if (!file) return;
    const nextPrice = kind === "price" ? file : priceFile;
    const nextLabel = kind === "label" ? file : labelFile;
    if (kind === "price") setPriceFile(file);
    else setLabelFile(file);
    setBusy(kind === "price" ? "Reading the price tag…" : "Reading the nutrition label…");
    setMessage("");
    try {
      const parsed = await scanFiles(nextPrice, nextLabel);
      applyParse(parsed);
      setScanned(true);
    } catch {
      setMessage("Could not read that photo. You can type the numbers instead.");
      setStatus("error");
    } finally {
      setBusy("");
    }
  }

  function applyParse(parsed: ShelfParse) {
    const unsure = new Set<string>();
    const take = (key: string, value: string | number | null, confidence: "high" | "low", setter: (value: string) => void) => {
      if (value == null || value === "") return;
      setter(String(value));
      if (confidence === "low") unsure.add(key);
    };
    take("name", parsed.name.value, parsed.name.confidence, setName);
    take("priceLocal", parsed.price.value, parsed.price.confidence, setPrice);
    if (parsed.currency.value) {
      setCurrency(parsed.currency.value);
      if (parsed.currency.confidence === "low") unsure.add("currency");
    }
    take("packageLabel", parsed.packageLabel.value, parsed.packageLabel.confidence, setPackageLabel);
    take("packageGrams", parsed.packageGrams.value, parsed.packageGrams.confidence, setPackageGrams);
    take("proteinGrams", parsed.proteinGrams.value, parsed.proteinGrams.confidence, setProtein);
    take("kcal", parsed.kcal.value, parsed.kcal.confidence, setKcal);
    setLow(unsure);
    setScanNote(parsed.note);
  }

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
    setCurrency("USD");
    setName("");
    setPrice("");
    setPackageLabel("");
    setPackageGrams("");
    setProtein("");
    setKcal("");
    setLow(new Set());
    setScanned(false);
    setScanNote("");
    setPriceFile(null);
    setLabelFile(null);
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div className="grid gap-2 sm:grid-cols-2">
        <ScanButton id="scan-price" label="Scan price tag" onFile={(file) => void onScan("price", file)} />
        <ScanButton id="scan-label" label="Scan nutrition label" onFile={(file) => void onScan("label", file)} />
      </div>
      {busy ? <p className="text-sm">{busy}</p> : null}
      {scanned ? (
        <p className="text-sm text-muted">
          Highlighted fields are a low-confidence read. Fix them, pick the store and country, then confirm.
          {scanNote ? ` ${scanNote}` : ""}
        </p>
      ) : (
        <p className="text-sm text-muted">On a phone, the scan buttons open the camera. You can also type everything.</p>
      )}
      <Field label="Food" name="name" required placeholder="Great Value cottage cheese" value={name} onChange={setName} warn={low.has("name")} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Store" name="store" required placeholder="Walmart" defaultValue={defaultStore} />
        <label className="block text-sm font-medium">
          Country
          <select
            name="country"
            value={country}
            onChange={(event) => {
              const next = event.target.value as Country;
              setCountry(next);
              if (!scanned) setCurrency(USUAL_CURRENCY[next]);
            }}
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
        <Field label="Package size" name="packageLabel" required placeholder="500 g" value={packageLabel} onChange={setPackageLabel} warn={low.has("packageLabel")} />
        <Field label="Package grams (optional)" name="packageGrams" type="number" step="0.01" placeholder="500" value={packageGrams} onChange={setPackageGrams} warn={low.has("packageGrams")} />
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Price" name="priceLocal" type="number" step="0.01" required placeholder="1.67" value={price} onChange={setPrice} warn={low.has("priceLocal")} />
        <label className="block text-sm font-medium">
          Currency
          {low.has("currency") ? <Warn /> : null}
          <select
            name="currency"
            value={currency}
            onChange={(event) => setCurrency(event.target.value as Currency)}
            className={`mt-1 w-full border-2 bg-card px-3 py-3 ${low.has("currency") ? "border-coral" : "border-ink"}`}
          >
            <option value="USD">USD</option>
            <option value="GBP">GBP</option>
            <option value="CAD">CAD</option>
            <option value="PHP">PHP</option>
          </select>
        </label>
        <Field label="Protein per package (g)" name="proteinGrams" type="number" step="0.01" required placeholder="72" value={protein} onChange={setProtein} warn={low.has("proteinGrams")} />
        <Field label="Calories in the package (optional)" name="kcal" type="number" step="0.01" placeholder="Leave blank if the label was not checked" value={kcal} onChange={setKcal} warn={low.has("kcal")} />
      </div>
      <Field label="Receipt, photo, or product link" name="sourceUrl" type="url" required={!scanned} placeholder="https://" />
      <Field label="Your email (optional)" name="email" type="email" placeholder="you@email.com" />
      {scanned ? <input type="hidden" name="scanned" value="1" /> : null}
      {scanned ? (
        <label className="flex items-start gap-2 text-sm font-medium">
          <input name="confirm_scan" value="yes" type="checkbox" required className="mt-1" />
          I checked the store, country, and these numbers.
        </label>
      ) : null}
      <label className="hp" aria-hidden="true">
        Company website
        <input name="company_url" tabIndex={-1} autoComplete="off" />
      </label>
      <button type="submit" disabled={status === "saving" || Boolean(busy)} className="border-2 border-ink bg-lime px-4 py-3 font-semibold disabled:opacity-60">
        {status === "saving" ? "Sending" : "Send for review"}
      </button>
      {message ? <p className={status === "error" ? "text-sm text-coral" : "text-sm"}>{message}</p> : null}
      <p className="text-sm text-muted">This does not go live. A reviewer checks the label and the price first.</p>
    </form>
  );
}

function ScanButton({ id, label, onFile }: { id: string; label: string; onFile: (file: File | null) => void }) {
  return (
    <label htmlFor={id} className="cursor-pointer border-2 border-ink bg-card px-3 py-3 text-center text-sm font-semibold">
      {label}
      <input
        id={id}
        name={id === "scan-price" ? "price_photo" : "label_photo"}
        type="file"
        accept="image/*"
        capture="environment"
        className="sr-only"
        onChange={(event) => onFile(event.target.files?.[0] ?? null)}
      />
    </label>
  );
}

function Warn() {
  return <span className="ml-2 font-mono text-[10px] uppercase tracking-wide text-coral">Check this</span>;
}

function Field({
  label,
  name,
  type = "text",
  required,
  placeholder,
  step,
  defaultValue,
  value,
  onChange,
  warn,
}: {
  label: string;
  name: string;
  type?: string;
  required?: boolean;
  placeholder?: string;
  step?: string;
  defaultValue?: string;
  value?: string;
  onChange?: (value: string) => void;
  warn?: boolean;
}) {
  const controlled = value != null && onChange != null;
  return (
    <label className="block text-sm font-medium">
      {label}
      {warn ? <Warn /> : null}
      <input
        name={name}
        type={type}
        required={required}
        placeholder={placeholder}
        step={step}
        defaultValue={controlled ? undefined : defaultValue}
        value={controlled ? value : undefined}
        onChange={controlled ? (event) => onChange(event.target.value) : undefined}
        min={type === "number" ? "0" : undefined}
        className={`mt-1 w-full border-2 bg-card px-3 py-3 font-normal ${warn ? "border-coral" : "border-ink"}`}
      />
    </label>
  );
}
