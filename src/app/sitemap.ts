import type { MetadataRoute } from "next";
import { pairParam, topPairs } from "@/lib/compare";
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
    ...topPairs(catalog.entries).map(([left, right]) => ({
      url: `${base}/vs/${pairParam(left.slug, right.slug)}`,
      lastModified: left.lastChecked > right.lastChecked ? left.lastChecked : right.lastChecked,
      changeFrequency: "weekly" as const,
      priority: 0.6,
    })),
    ...catalog.entries.map((entry) => ({
      url: `${base}/food/${entry.slug}`,
      lastModified: entry.lastChecked,
      changeFrequency: "weekly" as const,
      priority: 0.7,
    })),
  ];
}
