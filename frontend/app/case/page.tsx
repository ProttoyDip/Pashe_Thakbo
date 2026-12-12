import type { Metadata } from "next";
import { CaseScreen } from "@/components/agent/CaseScreen";

// Neutral title on purpose (DESIGN.md §10).
export const metadata: Metadata = { title: "Pashe Thakbo" };

/** Case file from /api/case/build: drafts to copy, nothing sent or kept. */
export default function Page() {
  return <CaseScreen />;
}
