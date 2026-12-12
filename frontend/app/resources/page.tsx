import type { Metadata } from "next";
import { metaFor } from "@/lib/pageMeta";
import { ResourcesExperience } from "@/components/resources/ResourcesExperience";
import { getResourceLibrary } from "@/lib/resources/library";

export const metadata: Metadata = metaFor("/resources");

/** Resources — library content is read on the server from the verified library. */
export default async function ResourcesPage() {
  const library = await getResourceLibrary();
  return <ResourcesExperience library={library} />;
}
