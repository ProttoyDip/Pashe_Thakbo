import type { Metadata } from "next";
import { CoachScreen } from "@/components/agent/HelperScreens";

// Neutral title on purpose (DESIGN.md §10).
export const metadata: Metadata = { title: "Pashe Thakbo" };

/** Parent practice (/api/coach). */
export default function Page() {
  return <CoachScreen />;
}
