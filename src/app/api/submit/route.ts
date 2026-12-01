import { NextResponse } from "next/server";
import { emailProblem, normalizeEmail } from "@/lib/email-guard";
import { storeScanPhoto } from "@/lib/scan-blob";
import { saveSubmission } from "@/lib/store";
import { CATEGORIES, COUNTRIES, CURRENCIES, type Category, type Country, type Currency } from "@/lib/types";

export async function POST(request: Request) {
  const form = await request.formData();
  if (String(form.get("company_url") || "").trim()) {
    return NextResponse.json({ ok: true, message: "Sent for review." });
  }

  const name = String(form.get("name") || "").trim();
  const store = String(form.get("store") || "").trim();
  const country = String(form.get("country") || "");
  const category = String(form.get("category") || "");
  const packageLabel = String(form.get("packageLabel") || "").trim();
  const currency = String(form.get("currency") || "");
  const scanned = String(form.get("scanned") || "") === "1";
  const confirmed = String(form.get("confirm_scan") || "") === "yes";
  const sourceUrlRaw = String(form.get("sourceUrl") || "").trim();
  const priceLocal = Number(form.get("priceLocal"));
  const proteinGrams = Number(form.get("proteinGrams"));
  const packageRaw = String(form.get("packageGrams") || "").trim();
  const packageGrams = packageRaw ? Number(packageRaw) : null;
  const kcalRaw = String(form.get("kcal") || "").trim();
  const kcal = kcalRaw ? Number(kcalRaw) : null;
  const emailRaw = String(form.get("email") || "").trim();
  const barcodeRaw = String(form.get("barcode") || "").replace(/\D/g, "");
  const barcode = barcodeRaw.length >= 6 && barcodeRaw.length <= 13 ? barcodeRaw : null;
  const servingSizeRaw = String(form.get("servingSizeG") || "").trim();
  const servingSizeG = servingSizeRaw ? Number(servingSizeRaw) : null;
  const servingsRaw = String(form.get("servingsPerPack") || "").trim();
  const servingsPerPack = servingsRaw ? Number(servingsRaw) : null;

  if (name.length < 2 || name.length > 160) return NextResponse.json({ error: "Add the food name." }, { status: 400 });
  if (store.length < 2 || store.length > 80) return NextResponse.json({ error: "Add the store." }, { status: 400 });
  if (!(COUNTRIES as readonly string[]).includes(country)) return NextResponse.json({ error: "Pick a country." }, { status: 400 });
  if (!(CATEGORIES as readonly string[]).includes(category)) return NextResponse.json({ error: "Pick a category." }, { status: 400 });
  if (!(CURRENCIES as readonly string[]).includes(currency)) return NextResponse.json({ error: "Pick a currency." }, { status: 400 });
  if (!packageLabel || packageLabel.length > 80) return NextResponse.json({ error: "Add the whole pack net weight." }, { status: 400 });
  if (!Number.isFinite(priceLocal) || priceLocal <= 0) return NextResponse.json({ error: "Add a price above zero." }, { status: 400 });
  if (!Number.isFinite(proteinGrams) || proteinGrams <= 0) return NextResponse.json({ error: "Add the protein grams on the package." }, { status: 400 });
  if (packageGrams != null && (!Number.isFinite(packageGrams) || packageGrams <= 0)) {
    return NextResponse.json({ error: "The whole pack weight should be a positive number." }, { status: 400 });
  }
  if (servingSizeG != null && (!Number.isFinite(servingSizeG) || servingSizeG <= 0)) {
    return NextResponse.json({ error: "Serving size should be a positive number, or left blank." }, { status: 400 });
  }
  if (servingsPerPack != null && (!Number.isFinite(servingsPerPack) || servingsPerPack <= 0)) {
    return NextResponse.json({ error: "Servings per pack should be a positive number, or left blank." }, { status: 400 });
  }
  if (kcal != null && (!Number.isFinite(kcal) || kcal <= 0)) {
    return NextResponse.json({ error: "Calories should be a positive number from the label, or left blank." }, { status: 400 });
  }
  if (scanned && !confirmed) {
    return NextResponse.json({ error: "Confirm the store, country, and the scanned numbers before sending." }, { status: 400 });
  }
  let sourceUrl = sourceUrlRaw;
  if (sourceUrl) {
    let parsedUrl: URL;
    try {
      parsedUrl = new URL(sourceUrl);
    } catch {
      return NextResponse.json({ error: "Add a link to the product, receipt, or photo." }, { status: 400 });
    }
    if (parsedUrl.protocol !== "https:" && parsedUrl.protocol !== "http:") {
      return NextResponse.json({ error: "The source link needs to be http or https." }, { status: 400 });
    }
  } else if (!scanned) {
    return NextResponse.json({ error: "Add a link to the product, receipt, or photo." }, { status: 400 });
  }
  let submitterEmail: string | null = null;
  if (emailRaw) {
    const problem = emailProblem(emailRaw);
    if (problem) return NextResponse.json({ error: problem }, { status: 400 });
    submitterEmail = normalizeEmail(emailRaw);
  }

  try {
    const priceFile = form.get("price_photo");
    const labelFile = form.get("label_photo");
    const pricePhotoUrl = priceFile instanceof File ? await storeScanPhoto(priceFile, "price") : null;
    const labelPhotoUrl = labelFile instanceof File ? await storeScanPhoto(labelFile, "label") : null;
    if (!sourceUrl) sourceUrl = pricePhotoUrl || labelPhotoUrl || "https://getprothink.com/scanned";
    const saved = await saveSubmission({
      name,
      store,
      country: country as Country,
      category: category as Category,
      packageLabel,
      packageGrams,
      priceLocal,
      currency: currency as Currency,
      proteinGrams,
      kcal,
      sourceUrl,
      submitterEmail,
      scanned,
      pricePhotoUrl,
      labelPhotoUrl,
      barcode,
      servingSizeG,
      servingsPerPack,
    });
    return NextResponse.json({
      ok: true,
      stored: saved.stored,
      message: saved.stored
        ? "Sent for review. It will not show on the board until it is approved."
        : "Received. The database is not connected, so this submission was not stored.",
    });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Could not save that submission." }, { status: 500 });
  }
}
