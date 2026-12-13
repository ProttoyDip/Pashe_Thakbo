import type { ReactNode } from "react";
import type { Metadata, Viewport } from "next";
import { Galada, Hind_Siliguri, Inter } from "next/font/google";
import { BondhuFab } from "@/components/assistant/BondhuFab";
import { AppProviders } from "@/components/layout/AppProviders";
import { QuickExitShortcut } from "@/components/layout/QuickExit";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { OfflineBanner } from "@/components/layout/OfflineBanner";
import { SmoothScroll } from "@/components/layout/SmoothScroll";
import { SITE } from "@/lib/pageMeta";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const hind = Hind_Siliguri({
  subsets: ["bengali", "latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-hind",
  display: "swap",
});
const galada = Galada({ subsets: ["bengali", "latin"], weight: "400", variable: "--font-galada", display: "swap" });

// Neutral tab title on purpose (DESIGN.md §10): nothing alarming to someone looking over her shoulder.
export const metadata: Metadata = {
  title: SITE.bn,
  description: "পাশে থাকবো — অনলাইনে হয়রানির শিকার মানুষ ও তাদের পরিবারের জন্য বাংলা-প্রথম সহায়তা। You are not alone.",
  referrer: "no-referrer",
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: "#f8f7ef",
  width: "device-width",
  initialScale: 1,
  // the on-screen keyboard shrinks the layout, so the sticky chat reply box stays above it
  interactiveWidget: "resizes-content",
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="bn" data-scroll-behavior="smooth" className={`${inter.variable} ${hind.variable} ${galada.variable}`}>
      <body className="flex min-h-dvh flex-col">
        <AppProviders>
          <QuickExitShortcut />
          <SmoothScroll />
          <SiteHeader />
          <OfflineBanner />
          <main id="main" className="flex-1" tabIndex={-1}>
            {children}
          </main>
          <SiteFooter />
          <BondhuFab />
        </AppProviders>
      </body>
    </html>
  );
}
