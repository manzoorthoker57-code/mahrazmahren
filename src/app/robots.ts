import { MetadataRoute } from "next";
import { BRAND_URL } from "@frontend/lib/brand";

export default function robots(): MetadataRoute.Robots {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || BRAND_URL;

  return {
    rules: [
      {
        userAgent: "*",
        allow: [
          "/",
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
        ],
        disallow: [
          "/admin",
          "/admin/*",
          "/dashboard",
          "/dashboard/*",
          "/api/*",
          "/reset-password",
        ],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
