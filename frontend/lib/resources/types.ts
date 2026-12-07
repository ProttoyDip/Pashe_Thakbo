import type { RouteKey } from "@/lib/routes";
import type { Bi, Source, VerificationStatus } from "@/lib/legal/types";

export type Audience = "self" | "family" | "minor" | "helper";

export const categoryIds = ["emergency", "legal", "removal", "report", "account", "evidence", "family", "helper", "care", "child"] as const;
export type CategoryId = (typeof categoryIds)[number];

export type ResourceKind = "helpline" | "service" | "guide" | "platform";

/**
 * One item of the verified resource library. Factual fields (phone, steps, links) are only
 * rendered when the item is publishable (verified/general + source + checked date).
 */
export type Resource = {
  id: string;
  kind: ResourceKind;
  cats: CategoryId[];
  /** Who it is most relevant for; omitted = everyone. */
  audience?: Audience[];
  /** Hidden for the "under 18" pathway (e.g. StopNCII is adults-only). */
  adultsOnly?: boolean;
  title: Bi;
  summary: Bi;
  forWhom?: Bi;
  steps?: Bi[];
  prepare?: Bi[];
  safety?: Bi[];
  phone?: string | null;
  hours?: Bi | null;
  /** Official action link; defaults to the source link. */
  actionUrl?: string | null;
  related?: string[];
  tools?: RouteKey[];
  /** Extra search words (Bangla, Banglish, English). */
  keywords?: string;
  /** Only shown when present in the library — never estimated. */
  readingMin?: number | null;
  status: VerificationStatus;
  source?: Source | null;
  checkedOn?: string | null;
  reviewedBy?: Bi | null;
};

export type Platform = {
  id: string;
  name: Bi;
  icon: string;
  desc: Bi;
  steps: Bi[];
  status: VerificationStatus;
  source?: Source | null;
  checkedOn?: string | null;
  reviewedBy?: Bi | null;
};

export type Collection = { id: string; title: Bi; desc: Bi; items: string[] };

export type ResourceLibrary = {
  resources: Resource[];
  platforms: Platform[];
  collections: Collection[];
  checkedOn: string;
  origin: "supabase" | "seed";
};
