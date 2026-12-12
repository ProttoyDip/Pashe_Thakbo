import type { Metadata } from "next";
import { metaFor } from "@/lib/pageMeta";
import { BystanderScreen } from "@/components/agent/HelperScreens";

export const metadata: Metadata = metaFor("/bystander");

/** Bystander help (/api/bystander). */
export default function Page() {
  return <BystanderScreen />;
}
