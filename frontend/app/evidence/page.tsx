import type { Metadata } from "next";
import { EvidenceKit } from "@/components/evidence/EvidenceKit";
import { getResourceLibrary } from "@/lib/resources/library";

// Neutral title on purpose (DESIGN.md §10).
export const metadata: Metadata = { title: "Pashe Thakbo" };

/**
 * Evidence Kit. The verified library is read on the server (for sources and services);
 * everything the visitor adds stays in the browser's memory only.
 */
export default async function EvidencePage() {
  const library = await getResourceLibrary();
  return <EvidenceKit resources={library.resources} />;
}
