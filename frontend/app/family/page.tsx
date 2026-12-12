import type { Metadata } from "next";
import { metaFor } from "@/lib/pageMeta";
import { FamilyGuide } from "@/components/family/FamilyGuide";

export const metadata: Metadata = metaFor("/family");

/** Family page — the practice chatbot only. */
export default function FamilyPage() {
  return <FamilyGuide />;
}
