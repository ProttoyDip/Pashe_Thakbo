import type { Metadata } from "next";
import { CaseNextScreen } from "@/components/agent/HelperScreens";

// Neutral title on purpose (DESIGN.md §10).
export const metadata: Metadata = { title: "Pashe Thakbo" };

/** Case next step (/api/case/next). */
export default function Page() {
  return <CaseNextScreen />;
}
