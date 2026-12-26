import { Suspense } from "react";
import type { Metadata } from "next";
import "@frontend/styles/globals.css";
import { BRAND_MOTTO, BRAND_NAME, BRAND_TAGLINE, BRAND_URL } from "@frontend/lib/brand";
import { LayoutHeader, LayoutMobileNav } from "@frontend/components/layout/LayoutChrome";
import { NavbarShell } from "@frontend/components/layout/NavbarShell";
import { Footer } from "@frontend/components/layout/Footer";
import { Toaster } from "@frontend/components/ui/Toaster";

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

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="h-full scroll-smooth">
      <body className="min-h-full flex flex-col bg-[#FAF8F5] text-[#14221B] selection:bg-amber-200 selection:text-emerald-950">
        <Suspense fallback={<NavbarShell />}>
          <LayoutHeader />
        </Suspense>
        <Toaster />
        <main className="flex-1">{children}</main>
        <Footer />
        <Suspense fallback={null}>
          <LayoutMobileNav />
        </Suspense>
      </body>
    </html>
  );
}
