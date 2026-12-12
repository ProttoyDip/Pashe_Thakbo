import type { Metadata } from "next";
import { SelfCheckScreen } from "@/components/agent/SelfCheckScreen";

// Neutral title on purpose (DESIGN.md §10).
export const metadata: Metadata = { title: "Pashe Thakbo" };

/** Self-check (/api/selfcheck): the danger question comes first. */
export default function Page() {
  return <SelfCheckScreen />;
}
