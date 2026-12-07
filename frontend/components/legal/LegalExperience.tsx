"use client";

import type { LegalLibrary } from "@/lib/legal/types";
import { CategoryBrowser } from "./CategoryBrowser";
import { ComplaintDraft } from "./ComplaintDraft";
import { DocumentLibrary } from "./DocumentLibrary";
import { KnowYourRights } from "./KnowYourRights";
import { LegalAid } from "./LegalAid";
import { LegalFaq } from "./LegalFaq";
import { LegalHero } from "./LegalHero";
import { PrepChecklist } from "./PrepChecklist";
import { RightsBand } from "./RightsBand";
import { TopicExplorer } from "./TopicExplorer";
import { TrustStrip } from "./TrustStrip";

/** Law & Rights page. Every legal fact shown comes from `library` and passes the verification rules. */
export function LegalExperience({ library }: { library: LegalLibrary }) {
  return (
    <div className="pb-6">
      <LegalHero />
      <TrustStrip library={library} />
      <RightsBand />
      <TopicExplorer entries={library.entries} />
      <KnowYourRights entries={library.entries} />
      <CategoryBrowser entries={library.entries} />
      <DocumentLibrary documents={library.documents} />
      <div className="mx-auto grid max-w-384 auto-rows-fr gap-6 px-4 pt-14 sm:px-6 lg:grid-cols-2 lg:px-10 lg:pt-20 xl:px-18">
        <PrepChecklist />
        <ComplaintDraft />
      </div>
      <LegalAid services={library.services} />
      <LegalFaq answers={library.faq} />
    </div>
  );
}
