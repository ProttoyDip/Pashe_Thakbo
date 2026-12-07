import { LegalExperience } from "@/components/legal/LegalExperience";
import { getLegalLibrary } from "@/lib/legal/library";

/** Law & Rights — legal content is fetched on the server from the verified library. */
export default async function LegalPage() {
  const library = await getLegalLibrary();
  return <LegalExperience library={library} />;
}
