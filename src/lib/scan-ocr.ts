"use client";

import { applyOffFacts, parseShelfText, type OffFacts, type ShelfParse } from "./scan-parse";

type Worker = {
  recognize: (image: File) => Promise<{ data: { text: string } }>;
  terminate: () => Promise<unknown>;
};

let workerPromise: Promise<Worker> | null = null;

async function worker(): Promise<Worker> {
  if (!workerPromise) {
    workerPromise = import("tesseract.js").then(({ createWorker }) => createWorker("eng"));
  }
  return workerPromise;
}

export async function readImageText(file: File): Promise<string> {
  const engine = await worker();
  const result = await engine.recognize(file);
  return result.data.text || "";
}

export async function readBarcode(file: File): Promise<string | null> {
  const Detector = (globalThis as { BarcodeDetector?: new (options?: { formats?: string[] }) => { detect: (source: ImageBitmap) => Promise<{ rawValue?: string }[]> } }).BarcodeDetector;
  if (!Detector) return null;
  try {
    const bitmap = await createImageBitmap(file);
    const codes = await new Detector({ formats: ["ean_13", "ean_8", "upc_a", "upc_e", "code_128", "qr_code"] }).detect(bitmap);
    bitmap.close();
    const value = codes[0]?.rawValue?.replace(/\D/g, "") || "";
    return value.length >= 8 ? value : null;
  } catch {
    return null;
  }
}

export async function lookupBarcode(code: string): Promise<OffFacts | null> {
  try {
    const response = await fetch(`/api/barcode/${encodeURIComponent(code)}`);
    if (!response.ok) return null;
    const body = (await response.json()) as {
      product?: {
        name?: string;
        proteinPer100?: number | null;
        proteinPerServing?: number | null;
        kcalPer100?: number | null;
        kcalPerServing?: number | null;
        packageGrams?: number | null;
      } | null;
    };
    const product = body.product;
    if (!product) return null;
    return {
      name: product.name || null,
      proteinPer100: product.proteinPer100 ?? null,
      proteinPerServing: product.proteinPerServing ?? null,
      kcalPer100: product.kcalPer100 ?? null,
      kcalPerServing: product.kcalPerServing ?? null,
      grams: product.packageGrams ?? null,
    };
  } catch {
    return null;
  }
}

export async function scanFiles(price: File | null, label: File | null): Promise<ShelfParse> {
  const [priceText, labelText] = await Promise.all([
    price ? readImageText(price) : Promise.resolve(""),
    label ? readImageText(label) : Promise.resolve(""),
  ]);
  let parsed = parseShelfText(priceText, labelText);
  const barcode = (price && (await readBarcode(price))) || (label && (await readBarcode(label))) || null;
  if (barcode) {
    const facts = await lookupBarcode(barcode);
    if (facts) parsed = applyOffFacts(parsed, facts);
  }
  return parsed;
}
