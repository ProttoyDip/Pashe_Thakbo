import type { Metadata } from "next";
import { FamilyGuide } from "@/components/family/FamilyGuide";

// Neutral title on purpose (DESIGN.md §10).
export const metadata: Metadata = { title: "Pashe Thakbo" };

/** Family page — the practice chatbot only. */
export default function FamilyPage() {
  return <FamilyGuide />;
}
