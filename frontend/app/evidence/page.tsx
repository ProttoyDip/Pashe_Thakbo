import type { Metadata } from "next";
import { metaFor } from "@/lib/pageMeta";
import { EvidenceScreen } from "@/components/agent/EvidenceScreen";

export const metadata: Metadata = metaFor("/evidence");

/** Evidence log: files are hashed on the phone; only metadata goes to /api/evidence/record. */
export default function Page() {
  return <EvidenceScreen />;
}
