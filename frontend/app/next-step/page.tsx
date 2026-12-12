import type { Metadata } from "next";
import { metaFor } from "@/lib/pageMeta";
import { CaseNextScreen } from "@/components/agent/HelperScreens";

export const metadata: Metadata = metaFor("/next-step");

/** Case next step (/api/case/next). */
export default function Page() {
  return <CaseNextScreen />;
}
