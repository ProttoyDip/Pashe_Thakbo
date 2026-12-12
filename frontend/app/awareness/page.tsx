import type { Metadata } from "next";
import { metaFor } from "@/lib/pageMeta";
import { InProgressPage } from "@/components/shared/InProgressPage";

export const metadata: Metadata = metaFor("/awareness");

export default function Page() {
  return <InProgressPage page="awareness" />;
}
