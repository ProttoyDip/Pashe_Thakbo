import type { Metadata } from "next";
import { metaFor } from "@/lib/pageMeta";
import { DeviceSafetyScreen } from "@/components/agent/HelperScreens";

export const metadata: Metadata = metaFor("/device-safety");

/** Phone safety (/api/device-safety). */
export default function Page() {
  return <DeviceSafetyScreen />;
}
