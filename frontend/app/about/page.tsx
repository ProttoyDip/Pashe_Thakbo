import type { Metadata } from "next";
import { AboutPage } from "@/components/about/AboutPage";

// Neutral title on purpose (DESIGN.md §10).
export const metadata: Metadata = { title: "Pashe Thakbo" };

/** About us: what Pashe Thakbo stands for, and Team Last_Call. */
export default function Page() {
  return <AboutPage />;
}
