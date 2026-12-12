import type { Metadata } from "next";
import { metaFor } from "@/lib/pageMeta";
import { CoachScreen } from "@/components/agent/HelperScreens";

export const metadata: Metadata = metaFor("/coach");

/** Parent practice (/api/coach). */
export default function Page() {
  return <CoachScreen />;
}
