import type { Metadata } from "next";
import { OpsStatus } from "@/components/ops/OpsStatus";
import { SITE } from "@/lib/pageMeta";

export const metadata: Metadata = { title: SITE.bn, robots: { index: false, follow: false } };

/** Local status page for the person running the laptop (proxy.ts: 404 through the tunnel). */
export default function Page() {
  return <OpsStatus />;
}
