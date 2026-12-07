/**
 * Takedown plan rules. Pure module (no React, no text) — unit-tested in __tests__/rules.test.ts.
 *
 * Safety rules enforced here:
 *  - Age routing: StopNCII only for 18+. Under 18 OR unknown → Take It Down + child helpline + PCSW.
 *  - Under 18 / unknown never gets an evidence step that asks for screenshots of the image.
 *  - The Google search step appears only when Google was selected.
 *  - Deepfakes add a manipulated-content step.
 * Every step points at a library id (resource / platform) or a "pending" key that the page
 * renders as "being checked" — nothing here states a fact on its own.
 */

export const harmTypes = ["intimate", "deepfake", "fake", "threat", "doxx", "hacked"] as const;
export type HarmType = (typeof harmTypes)[number];

export const ageGroups = ["adult", "minor", "unknown"] as const;
export type AgeGroup = (typeof ageGroups)[number];

/** Places a visitor can pick besides the library platforms. */
export const extraPlaces = ["google", "website"] as const;
export type ExtraPlace = (typeof extraPlaces)[number];

export type PlanInput = { type: HarmType | null; platforms: string[]; age: AgeGroup | null };

export type PlanStep =
  | { key: string; kind: "evidence"; variant: "standard" | "linksOnly" }
  | { key: string; kind: "resource"; id: string }
  | { key: string; kind: "platform"; id: string }
  | { key: string; kind: "pending"; id: "google" | "website" | "appeal" }
  | { key: string; kind: "manipulated" }
  | { key: string; kind: "notRemoved" };

/** Image-based harm: where hash services and the strict "never look again" rules apply. */
export const isImageHarm = (t: HarmType | null) => t === "intimate" || t === "deepfake";

/** Under 18 and "not sure" are treated the same — the safer route. */
export const treatAsMinor = (age: AgeGroup | null) => age !== "adult";

/** The hash-matching service for this age. Never StopNCII unless the visitor said 18+. */
export function hashServiceFor(age: AgeGroup | null): "stopncii" | "takeitdown" {
  return age === "adult" ? "stopncii" : "takeitdown";
}

export function buildTakedownPlan(input: PlanInput): PlanStep[] {
  const { type, age } = input;
  if (!type) return [];
  const minor = treatAsMinor(age);
  const steps: PlanStep[] = [];
  const seen = new Set<string>();
  const add = (s: PlanStep) => {
    if (seen.has(s.key)) return;
    seen.add(s.key);
    steps.push(s);
  };

  // 1. hacked accounts: get back in first
  if (type === "hacked") {
    add({ key: "res:guide-recovery", kind: "resource", id: "guide-recovery" });
  }

  // 2. evidence first — links and account names only for under 18 / unknown with image harm
  add({ key: "evidence", kind: "evidence", variant: minor && isImageHarm(type) ? "linksOnly" : "standard" });

  // 3. hash-matching service (intimate images only — the library describes them for intimate images)
  if (type === "intimate") {
    const svc = hashServiceFor(age);
    add({ key: `res:${svc}`, kind: "resource", id: svc });
  }

  // 4. deepfakes: say it is manipulated when reporting
  if (type === "deepfake") add({ key: "manipulated", kind: "manipulated" });

  // 5. each place it appears
  const places = [...new Set(input.platforms)];
  for (const p of places) {
    if (p === "google") add({ key: "pending:google", kind: "pending", id: "google" });
    else if (p === "website") add({ key: "pending:website", kind: "pending", id: "website" });
    else add({ key: `plat:${p}`, kind: "platform", id: p });
  }

  // 6. type-specific guides
  if (type === "fake") add({ key: "res:guide-fake", kind: "resource", id: "guide-fake" });
  if (type === "doxx") add({ key: "res:guide-privacy", kind: "resource", id: "guide-privacy" });
  if (type === "hacked") add({ key: "res:guide-2sv", kind: "resource", id: "guide-2sv" });

  // 7. under 18 / unknown: child helpline
  if (minor) add({ key: "res:childprot", kind: "resource", id: "childprot" });

  // 8. police cyber support
  add({ key: "res:pcsw", kind: "resource", id: "pcsw" });

  // 9. what to do if it stays up
  add({ key: "notRemoved", kind: "notRemoved" });
  return steps;
}

/** Every resource id a plan can reference (handy for tests and for preloading). */
export function resourceIds(plan: PlanStep[]): string[] {
  return plan.flatMap((s) => (s.kind === "resource" ? [s.id] : []));
}
