import type { Metadata } from "next";
import { metaFor } from "@/lib/pageMeta";
import { StartFlow } from "@/components/help/StartFlow";

export const metadata: Metadata = metaFor("/start");

export default function StartPage() {
  return <StartFlow />;
}
