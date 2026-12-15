import type { MetadataRoute } from "next";
import { getLiveGuwahatiPincodes } from "@/lib/pincodes";

const SITE_URL = "https://sitefindr.dulfercement.co.in";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const livePincodes = await getLiveGuwahatiPincodes().catch(() => []);

  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: `${SITE_URL}/`,
      lastModified: now,
      changeFrequency: "daily",
      priority: 1.0,
    },
    {
      url: `${SITE_URL}/construction-sites-guwahati`,
      lastModified: now,
      changeFrequency: "daily",
      priority: 0.95,
    },
    {
      url: `${SITE_URL}/northeast-construction-intelligence`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${SITE_URL}/active-sites`,
      lastModified: now,
      changeFrequency: "daily",
      priority: 0.85,
    },
    {
      url: `${SITE_URL}/plans`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.8,
    },
    {
      url: `${SITE_URL}/about`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.6,
    },
    {
      url: `${SITE_URL}/contact`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.6,
    },
  ];

  const localityRoutes: MetadataRoute.Sitemap = livePincodes.map((p) => ({
    url: `${SITE_URL}/guwahati/${p.pincode}`,
    lastModified: p.lastUpdatedAt ? new Date(p.lastUpdatedAt) : now,
    changeFrequency: "daily",
    priority: 0.85,
  }));

  return [...staticRoutes, ...localityRoutes];
}