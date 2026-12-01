import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/format";
import { getCatalog } from "@/lib/store";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const catalog = await getCatalog();
  const base = siteUrl();
  const latest = catalog.entries.reduce((max, entry) => (entry.lastChecked > max ? entry.lastChecked : max), "2026-11-30");
  return [
    { url: base, lastModified: latest, changeFrequency: "daily", priority: 1 },
    { url: `${base}/submit`, lastModified: latest, changeFrequency: "monthly", priority: 0.5 },
    { url: `${base}/sponsor`, lastModified: latest, changeFrequency: "monthly", priority: 0.6 },
    { url: `${base}/cart`, lastModified: latest, changeFrequency: "weekly", priority: 0.6 },
    { url: `${base}/issue/latest`, lastModified: latest, changeFrequency: "weekly", priority: 0.5 },
    ...catalog.entries.map((entry) => ({
      url: `${base}/food/${entry.slug}`,
      lastModified: entry.lastChecked,
      changeFrequency: "weekly" as const,
      priority: 0.7,
    })),
  ];
}
