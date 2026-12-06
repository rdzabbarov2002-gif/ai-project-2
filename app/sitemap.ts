import type { MetadataRoute } from "next";
import { siteOrigin } from "@/config/site";
import { sitemapFor } from "@/lib/seo";

/**
 * The fixed public pages (lib/seo.ts). Sprint 7 removed the per-tool pages,
 * so the sitemap no longer reads the database.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  return sitemapFor(siteOrigin());
}
