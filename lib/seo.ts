import type { MetadataRoute } from "next";

/**
 * robots.txt and sitemap.xml (app/robots.ts, app/sitemap.ts), as pure
 * functions of the environment so they can be tested.
 */

/**
 * Pages for search engines: public, and the same for everyone. Sprint 7
 * removed the legacy /tools, /templates and /changelog pages — the public
 * site is the SMM campaign homepage, pricing, FAQ and the legal pages.
 */
export const PUBLIC_PATHS = ["/", "/pricing", "/faq", "/privacy", "/terms"];

/** Per-person pages and endpoints — nothing for a search engine. */
export const PRIVATE_PATHS = [
  "/api/",
  "/auth/",
  "/approve",
  "/dashboard",
  "/campaigns",
  "/onboarding",
  "/profile",
  "/settings",
  "/reset-password",
];

/**
 * Production is indexed; previews, staging and local runs are not, so a
 * preview URL never competes with the real site in search results.
 */
export function robotsFor(
  origin: string,
  env: Record<string, string | undefined>,
): MetadataRoute.Robots {
  if (env.VERCEL_ENV !== "production") {
    return { rules: { userAgent: "*", disallow: "/" } };
  }
  return {
    rules: { userAgent: "*", allow: "/", disallow: PRIVATE_PATHS },
    sitemap: `${origin}/sitemap.xml`,
  };
}

export function sitemapFor(origin: string): MetadataRoute.Sitemap {
  return PUBLIC_PATHS.map((path) => ({
    url: `${origin}${path === "/" ? "" : path}`,
    changeFrequency: "weekly" as const,
    priority: path === "/" ? 1 : 0.7,
  }));
}
