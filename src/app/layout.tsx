import type { Metadata } from "next";
import "@frontend/styles/globals.css";
import { BRAND_MOTTO, BRAND_NAME, BRAND_TAGLINE, BRAND_URL } from "@frontend/lib/brand";
import { Navbar } from "@frontend/components/layout/Navbar";
import { Footer } from "@frontend/components/layout/Footer";
import { MobileNav } from "@frontend/components/layout/MobileNav";
import { Toaster } from "@frontend/components/ui/Toaster";
import { getLayoutUserNavData } from "@backend/services/site-data";

export const metadata: Metadata = {
  title: `${BRAND_NAME} — ${BRAND_TAGLINE} | Kashmiri Matrimonial`,
  description: `${BRAND_MOTTO} The trusted, premium, and culturally authentic matrimonial platform for Kashmiri Muslims and families across Kashmir, India, and worldwide.`,
  keywords: [
    "Kashmiri Matrimonial",
    "Kashmir Rishtay",
    BRAND_NAME,
    "Kashmiri Muslim Marriage",
    "Srinagar Matrimony",
    "Kashmiri Brides",
    "Kashmiri Grooms",
  ],
  openGraph: {
    title: `${BRAND_NAME} — Kashmiri Matrimonial Platform`,
    description: `${BRAND_TAGLINE}. ${BRAND_MOTTO}`,
    url: BRAND_URL,
    siteName: BRAND_NAME,
    type: "website",
  },
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const userNavData = await getLayoutUserNavData();

  return (
    <html lang="en" className="h-full scroll-smooth">
      <body className="min-h-full flex flex-col bg-[#FAF8F5] text-[#14221B] selection:bg-amber-200 selection:text-emerald-950">
        <Navbar user={userNavData} />
        <Toaster />
        <main className="flex-1">{children}</main>
        <Footer />
        <MobileNav user={userNavData} />
      </body>
    </html>
  );
}
