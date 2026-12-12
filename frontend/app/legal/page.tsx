import type { Metadata } from "next";
import { LegalScreen } from "@/components/agent/LegalScreen";

// Neutral title on purpose (DESIGN.md §10).
export const metadata: Metadata = { title: "Pashe Thakbo" };

/** Law & Rights from the API library (/api/legal/entries, /api/legal/services, /api/plan). */
export default function Page() {
  return <LegalScreen />;
}
