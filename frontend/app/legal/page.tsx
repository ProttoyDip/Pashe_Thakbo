import type { Metadata } from "next";
import { metaFor } from "@/lib/pageMeta";
import { LegalExperience } from "@/components/legal/LegalExperience";
import { getLegalLibrary } from "@/lib/legal/library";

export const metadata: Metadata = metaFor("/legal");

/** Law & Rights — legal content is fetched on the server from the verified library. */
export default async function LegalPage() {
  const library = await getLegalLibrary();
  return <LegalExperience library={library} />;
}
