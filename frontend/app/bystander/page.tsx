import type { Metadata } from "next";
import { BystanderScreen } from "@/components/agent/HelperScreens";

// Neutral title on purpose (DESIGN.md §10).
export const metadata: Metadata = { title: "Pashe Thakbo" };

/** Bystander help (/api/bystander). */
export default function Page() {
  return <BystanderScreen />;
}
