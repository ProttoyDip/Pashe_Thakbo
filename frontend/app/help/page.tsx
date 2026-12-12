import type { Metadata } from "next";
import { metaFor } from "@/lib/pageMeta";
import { HowToGetHelp } from "@/components/help/HowToGetHelp";

export const metadata: Metadata = metaFor("/help");

export default function HelpPage() {
  return (
    <div className="pb-4">
      <HowToGetHelp as="h1" />
    </div>
  );
}
