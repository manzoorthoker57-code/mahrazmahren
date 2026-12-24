import { MetadataRoute } from "next";
import { BRAND_URL } from "@frontend/lib/brand";

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || BRAND_URL;
  const now = new Date();

  const publicRoutes = [
    "",
    "/about",
    "/how-it-works",
    "/pricing",
    "/contact",
    "/privacy",
    "/terms",
    "/safety",
    "/community-guidelines",
    "/refund-policy",
    "/discover",
    "/register",
    "/login",
  ];

  return publicRoutes.map((route) => ({
    url: `${baseUrl}${route}`,
    lastModified: now,
    changeFrequency: route === "" || route === "/discover" ? "daily" : "weekly",
    priority: route === "" ? 1.0 : route === "/discover" ? 0.9 : 0.7,
  }));
}
