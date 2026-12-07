import { emergencyContacts } from "@/lib/emergency";
import { getLegalLibrary } from "@/lib/legal/library";
import type { LegalService } from "@/lib/legal/types";
import { CHECKED, seedCollections, seedPlatforms, seedResources } from "./seed";
import type { Audience, CategoryId, Resource, ResourceLibrary } from "./types";

/** How each verified legal-library service is grouped on the Resources page. */
const serviceMeta: Record<string, { cats: CategoryId[]; audience?: Audience[]; keywords: string }> = {
  nlaso: { cats: ["legal"], keywords: "legal aid free ain poramorsho 16699 আইনি সহায়তা বিনামূল্যে পরামর্শ" },
  blast: { cats: ["legal"], keywords: "legal aid blast ain আইনি সহায়তা" },
  ask: { cats: ["legal"], keywords: "legal aid ask ain salish আইনি সহায়তা" },
  pcsw: { cats: ["report", "emergency"], keywords: "pcsw police cyber complaint report ovijog পুলিশ অভিযোগ রিপোর্ট" },
  helpline109: { cats: ["emergency", "family", "care", "helper"], audience: ["self", "family", "helper"], keywords: "109 helpline women nari সহায়তা নারী হেল্পলাইন" },
  childprot: { cats: ["child", "emergency", "helper"], audience: ["minor", "family", "helper"], keywords: "1098 child shishu শিশু হেল্পলাইন" },
};

function fromService(s: LegalService): Resource | null {
  const meta = serviceMeta[s.id];
  if (!meta) return null;
  return {
    id: s.id,
    kind: "helpline",
    cats: meta.cats,
    audience: meta.audience,
    title: s.name,
    summary: s.provides ?? s.orgType ?? s.name,
    forWhom: s.orgType ?? undefined,
    phone: s.phone,
    hours: s.hours,
    actionUrl: s.website ?? null,
    keywords: meta.keywords,
    status: s.status,
    source: s.source,
    checkedOn: s.checkedOn,
    reviewedBy: typeof s.reviewedBy === "string" ? { bn: s.reviewedBy, en: s.reviewedBy } : (s.reviewedBy ?? null),
  };
}

/**
 * Resources library, read on the server. Helplines and legal services come from the verified legal
 * library (Supabase when connected); guides, platform pages and collections from the team-checked seed.
 */
export async function getResourceLibrary(): Promise<ResourceLibrary> {
  const legal = await getLegalLibrary();
  const services = legal.services.map(fromService).filter((r): r is Resource => r !== null);
  const dates = [CHECKED, ...services.map((s) => s.checkedOn ?? "")].filter(Boolean).sort();
  // 999 comes from the central emergency list, never typed into content
  const e999 = emergencyContacts.find((c) => c.id === "999")?.display ?? null;
  const seed = seedResources.map((r) => (r.id === "emergency-999" ? { ...r, phone: e999 } : r));
  return {
    resources: [...seed.slice(0, 1), ...services, ...seed.slice(1)],
    platforms: seedPlatforms,
    collections: seedCollections,
    checkedOn: dates[dates.length - 1],
    origin: legal.origin === "supabase" ? "supabase" : "seed",
  };
}
