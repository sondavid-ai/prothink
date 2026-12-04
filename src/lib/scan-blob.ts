import { put } from "@vercel/blob";

export function blobConfigured(): boolean {
  return Boolean(process.env.BLOB_READ_WRITE_TOKEN);
}

/** Uploads one scan photo. Returns null when Blob is not configured or the upload fails. */
export async function storeScanPhoto(file: File, kind: "price" | "label"): Promise<string | null> {
  if (!blobConfigured() || file.size === 0) return null;
  try {
    const safeName = file.name.replace(/[^a-zA-Z0-9.]+/g, "-").slice(0, 40) || "photo.jpg";
    const blob = await put(`scans/${kind}-${Date.now()}-${safeName}`, file, {
      access: "public",
      token: process.env.BLOB_READ_WRITE_TOKEN,
    });
    return blob.url;
  } catch (error) {
    console.error("ProTh!nk scan photo was not stored", error);
    return null;
  }
}
