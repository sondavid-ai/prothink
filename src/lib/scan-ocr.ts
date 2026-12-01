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
    const response = await fetch(`https://world.openfoodfacts.org/api/v2/product/${code}.json`);
    if (!response.ok) return null;
    const body = (await response.json()) as {
      product?: {
        product_name?: string;
        nutriments?: Record<string, number>;
        product_quantity?: string | number;
      };
    };
    const product = body.product;
    if (!product) return null;
    const nutriments = product.nutriments || {};
    const quantity = Number(product.product_quantity);
    return {
      name: product.product_name || null,
      proteinPer100: numberOrNull(nutriments.proteins_100g),
      proteinPerServing: numberOrNull(nutriments.proteins_serving),
      kcalPer100: numberOrNull(nutriments["energy-kcal_100g"]),
      kcalPerServing: numberOrNull(nutriments["energy-kcal_serving"]),
      grams: Number.isFinite(quantity) && quantity > 0 ? quantity : null,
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

function numberOrNull(value: number | undefined): number | null {
  return typeof value === "number" && Number.isFinite(value) && value > 0 ? value : null;
}
