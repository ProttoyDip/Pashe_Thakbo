/**
 * Typed models for the verified legal library (Supabase). No legal text lives in the code:
 * components only render what these rows contain, and only when verification allows it.
 */

/**
 * verified        — checked by the legal reviewer; shown with source, date and reviewer.
 * general         — general practical guidance (no legal interpretation) checked by the team against a
 *                   public source; shown with a "general info" badge, source, date and "lawyer review pending".
 * under_review    — hidden behind a review notice.
 * outdated        — never shown as current.
 * missing_source  — never published.
 */
export type VerificationStatus = "verified" | "general" | "under_review" | "outdated" | "missing_source";

export type Bi = { bn: string; en: string };

export type Source = {
  authority: string | Bi; // the body that publishes the source
  url: string; // source link
};

type Verified = {
  status: VerificationStatus;
  source?: Source | null;
  checkedOn?: string | null; // ISO date the content was last checked (preserved in snapshots)
  reviewedBy?: string | Bi | null; // reviewer role/name from the library
};

export type LegalEntry = Verified & {
  id: string;
  topicIds: string[]; // which of the 12 topics this entry supports
  categoryId?: string | null; // A–F navigation category
  rightId?: string | null; // Know-your-rights card id
  audience: "all" | "adult" | "under18";
  title: { bn: string; en: string };
  claim: { bn: string; en: string }; // the legal statement — shown only when verified
  appliesTo?: { bn: string; en: string } | null;
  steps?: { bn: string; en: string } | null;
};

export type LegalDocument = Verified & {
  id: string;
  name: { bn: string; en: string }; // official names come from the library
  docType: { bn: string; en: string };
  categoryId: string;
  note?: Bi | null;
};

export type LegalService = Verified & {
  id: string;
  name: { bn: string; en: string };
  orgType?: { bn: string; en: string } | null;
  provides?: { bn: string; en: string } | null;
  phone?: string | null; // phone numbers only ever come from the database
  website?: string | null;
  email?: string | null;
  hours?: { bn: string; en: string } | null;
};

export type FaqAnswer = Verified & {
  id: string; // matches a question id in the dictionaries
  answer: { bn: string; en: string };
};

export type LegalLibrary = {
  entries: LegalEntry[];
  documents: LegalDocument[];
  services: LegalService[];
  faq: FaqAnswer[];
  /** where the data came from — "none" means no verified library is connected yet */
  origin: "supabase" | "seed" | "none";
};

/** Verified + has a traceable source and a check date. Anything else must not be shown as a fact. */
export function isPublishable(v: Verified): boolean {
  return (v.status === "verified" || v.status === "general") && !!v.source?.url && !!v.checkedOn;
}

/** Shown status for an item: publishable items keep their own status, the rest fall back safely. */
export function shownStatus(v?: Verified | null): VerificationStatus {
  if (!v) return "under_review";
  if (isPublishable(v)) return v.status;
  return v.status === "outdated" ? "outdated" : "under_review";
}

/** Rows with no source are never published at all, not even as a notice. */
export function isListed(v: Verified): boolean {
  return v.status !== "missing_source";
}
