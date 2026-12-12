import type { Metadata } from "next";
import { metaFor } from "@/lib/pageMeta";
import { TakedownGuide } from "@/components/takedown/TakedownGuide";
import { getResourceLibrary } from "@/lib/resources/library";

export const metadata: Metadata = metaFor("/takedown");

/**
 * Guide to removing harmful content. Services, platform steps and sources come from the verified
 * library (read on the server); plans, tracker notes and pasted links stay in the browser's memory.
 */
export default async function TakedownPage() {
  const library = await getResourceLibrary();
  return <TakedownGuide resources={library.resources} platforms={library.platforms} />;
}
