import type { Metadata } from "next";
import { metaFor } from "@/lib/pageMeta";
import { SelfCheckScreen } from "@/components/agent/SelfCheckScreen";

export const metadata: Metadata = metaFor("/selfcheck");

/** Self-check (/api/selfcheck): the danger question comes first. */
export default function Page() {
  return <SelfCheckScreen />;
}
