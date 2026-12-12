import type { Metadata } from "next";
import { metaFor } from "@/lib/pageMeta";
import { AboutPage } from "@/components/about/AboutPage";

export const metadata: Metadata = metaFor("/about");

/** About us: what Pashe Thakbo stands for, and Team Last_Call. */
export default function Page() {
  return <AboutPage />;
}
