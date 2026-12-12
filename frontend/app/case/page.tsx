import type { Metadata } from "next";
import { metaFor } from "@/lib/pageMeta";
import { CaseScreen } from "@/components/agent/CaseScreen";

export const metadata: Metadata = metaFor("/case");

/** Case file from /api/case/build: drafts to copy, nothing sent or kept. */
export default function Page() {
  return <CaseScreen />;
}
