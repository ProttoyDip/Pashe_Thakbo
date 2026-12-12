import type { Metadata } from "next";
import { DeviceSafetyScreen } from "@/components/agent/HelperScreens";

// Neutral title on purpose (DESIGN.md §10).
export const metadata: Metadata = { title: "Pashe Thakbo" };

/** Phone safety (/api/device-safety). */
export default function Page() {
  return <DeviceSafetyScreen />;
}
