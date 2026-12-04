import { mapOffProduct, normalizeBarcode, type BarcodeProduct, type OffProduct } from "./barcode";

const USER_AGENT = "ProThink/1.0 (getprothink.com)";
const TTL_MS = 24 * 60 * 60 * 1000;
const cache = new Map<string, { at: number; product: BarcodeProduct | null }>();

export async function lookupOpenFoodFacts(rawCode: string): Promise<BarcodeProduct | null> {
  const code = normalizeBarcode(rawCode);
  if (!code) return null;
  const hit = cache.get(code);
  if (hit && Date.now() - hit.at < TTL_MS) return hit.product;

  const product = (await fetchProduct(code)) ?? (code.length === 12 ? await fetchProduct(`0${code}`) : null);
  const mapped = product ? mapOffProduct(product.code, product.product) : null;
  cache.set(code, { at: Date.now(), product: mapped });
  if (mapped && mapped.code !== code) cache.set(mapped.code, { at: Date.now(), product: mapped });
  return mapped;
}

async function fetchProduct(code: string): Promise<{ code: string; product: OffProduct } | null> {
  try {
    const response = await fetch(`https://world.openfoodfacts.org/api/v2/product/${code}.json`, {
      headers: { "User-Agent": USER_AGENT, Accept: "application/json" },
      signal: AbortSignal.timeout(8000),
      next: { revalidate: 86_400 },
    });
    if (!response.ok) return null;
    const body = (await response.json()) as { status?: number; product?: OffProduct };
    if (body.status !== 1 || !body.product) return null;
    return { code, product: body.product };
  } catch (error) {
    console.error("ProTh!nk barcode lookup failed", error);
    return null;
  }
}
