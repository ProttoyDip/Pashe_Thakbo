import type { Metadata } from "next";
import { EvidenceScreen } from "@/components/agent/EvidenceScreen";

// Neutral title on purpose (DESIGN.md §10).
export const metadata: Metadata = { title: "Pashe Thakbo" };

/** Evidence log: files are hashed on the phone; only metadata goes to /api/evidence/record. */
export default function Page() {
  return <EvidenceScreen />;
}
