import type { Resource } from "../resources/types";
import type { AbuseType, Bi, Context, ToolId } from "./types";

/**
 * Personal plan. Steps are written by Pashe Thakbo, but every step is anchored to a resource
 * from the verified library — its source and "last checked" date are shown with the step, and a
 * step is dropped if its resource isn't publishable. Pure module — unit-tested in plan.test.ts.
 */

export type Need = "safe" | "evidence" | "removal" | "platform" | "account" | "cyber" | "police" | "legal" | "support" | "family" | "care";

export type PlanStep = {
  id: Need;
  title: Bi;
  body: Bi;
  why: Bi;
  resId: string;
  tool?: ToolId;
};

const b = (bn: string, en: string): Bi => ({ bn, en });

/** Same rule as lib/legal/types `isPublishable`, duplicated so this module stays dependency-free. */
export const publishable = (r?: Resource | null): r is Resource =>
  !!r && (r.status === "verified" || r.status === "general") && !!r.source?.url && !!r.checkedOn;

const needsFor: Record<AbuseType, Need[]> = {
  sextortion: ["safe", "evidence", "removal", "platform", "legal", "care"],
  leaked: ["evidence", "removal", "platform", "legal", "care"],
  deepfake: ["evidence", "removal", "platform", "legal", "care"],
  fake: ["evidence", "platform", "account", "police", "legal"],
  hacked: ["account", "evidence", "cyber", "legal"],
  stalking: ["safe", "account", "evidence", "police", "support"],
  threats: ["safe", "evidence", "platform", "police", "support"],
  doxxing: ["safe", "account", "evidence", "platform", "police"],
};
const general: Need[] = ["evidence", "support", "legal", "care"];

/** Which resource backs a need, given the types and context. Age routing never mixes StopNCII / Take It Down. */
function resourceFor(need: Need, types: AbuseType[], ctx: Context): string {
  switch (need) {
    case "safe":
      return "emergency-999";
    case "evidence":
      return "guide-evidence";
    case "removal":
      return ctx.age === "under18" ? "takeitdown" : ctx.age === "adult" ? "stopncii" : "guide-removal";
    case "platform": {
      if (types.includes("fake")) return "guide-fake";
      const images = types.some((t) => t === "leaked" || t === "sextortion" || t === "deepfake");
      // the general removal guide cites StopNCII (18+), so a minor's plan uses the Take It Down route instead
      if (images) return ctx.age === "under18" ? "takeitdown" : "guide-removal";
      return "guide-social";
    }
    case "account":
      return types.includes("hacked") ? "guide-recovery" : types.includes("stalking") ? "guide-phone" : "guide-privacy";
    case "cyber":
      return "cirt";
    case "police":
      return "guide-pcsw";
    case "legal":
      return "nlaso";
    case "support":
    case "family":
      return ctx.age === "under18" ? "childprot" : "helpline109";
    case "care":
      return "care-counselling";
  }
}

const copy: Record<Need, Omit<PlanStep, "id" | "resId">> = {
  safe: {
    title: b("আগে নিজের নিরাপত্তা", "Your safety first"),
    body: b("বিপদ মনে হলে নিরাপদ জায়গায় যান এবং বিশ্বস্ত কাউকে জানান। জরুরি হলে ফোন করুন।", "If you feel unsafe, move somewhere safe and tell someone you trust. Call if it's an emergency."),
    why: b("বাকি সব কাজ পরে করা যায় — আপনার নিরাপত্তা আগে।", "Everything else can wait — your safety comes first."),
  },
  evidence: {
    title: b("প্রমাণ গুছিয়ে রাখুন", "Keep the evidence"),
    body: b("কিছু মুছে ফেলার আগে স্ক্রিনশট, লিংক, তারিখ ও সময় রেখে দিন।", "Before anything is deleted, keep screenshots, links, dates and times."),
    why: b("পরে রিপোর্ট বা অভিযোগ করতে চাইলে কাজে লাগতে পারে — সিদ্ধান্ত আপনার।", "It may help later if you choose to report or complain — the decision is yours."),
    tool: "evidence",
  },
  removal: {
    title: b("ছবি ছড়ানো ঠেকানোর চেষ্টা", "Try to stop images spreading"),
    body: b("ছবির একটি ডিজিটাল ছাপ তৈরি করে অংশীদার প্ল্যাটফর্মগুলোকে মিলিয়ে দেখতে বলা যায়। ছবি নিজে পাঠাতে হয় না।", "A digital fingerprint of the image can be shared with partner platforms to match against. The image itself isn't sent."),
    why: b("এতে আরও ছড়ানো কমতে পারে — তবে সরানো নিশ্চিত নয়।", "It may reduce further spreading — but removal is not guaranteed."),
    tool: "takedown",
  },
  platform: {
    title: b("প্ল্যাটফর্মে রিপোর্ট করুন", "Report on the platform"),
    body: b("যেখানে পোস্ট, প্রোফাইল বা মেসেজ আছে, সেই প্ল্যাটফর্মের অফিসিয়াল রিপোর্ট অপশন ব্যবহার করুন।", "Use the official report option of the platform where the post, profile or message is."),
    why: b("প্ল্যাটফর্ম তাদের নিয়ম অনুযায়ী ব্যবস্থা নিতে পারে — ফলাফল নিশ্চিত নয়।", "The platform may act under its rules — the outcome isn't guaranteed."),
    tool: "takedown",
  },
  account: {
    title: b("অ্যাকাউন্ট সুরক্ষিত করুন", "Secure your accounts"),
    body: b("পাসওয়ার্ড বদলান, দুই ধাপের যাচাই চালু করুন, কে কী দেখতে পায় তা ঠিক করুন।", "Change passwords, turn on two-step verification and check who can see what."),
    why: b("আরও তথ্য বা অ্যাকাউন্ট হাতছাড়া হওয়ার ঝুঁকি কমে।", "It lowers the risk of losing more information or accounts."),
    tool: "library",
  },
  cyber: {
    title: b("সাইবার ঘটনা জানাতে পারেন", "You can report the cyber incident"),
    body: b("হ্যাকিং বা অননুমোদিত প্রবেশের ঘটনা সরকারি সাইবার নিরাপত্তা দলের অনলাইন ফর্মে জানানো যায়।", "Hacking or unauthorised access can be reported through the government cyber security team's online form."),
    why: b("তারা প্রযুক্তিগত ঘটনা দেখে — চাইলে তবেই জানান।", "They handle technical incidents — report only if you want to."),
    tool: "help",
  },
  police: {
    title: b("চাইলে অভিযোগের প্রস্তুতি", "If you choose: prepare a complaint"),
    body: b("পুলিশ সাইবার সাপোর্ট ফর উইমেন-এ অভিযোগ করা যায়। আগে বিনামূল্যে আইনি পরামর্শ নিয়ে সিদ্ধান্ত নিতে পারেন।", "You can complain to Police Cyber Support for Women. You may get free legal advice first, then decide."),
    why: b("অভিযোগ করা বা না করা — দুটোই আপনার সিদ্ধান্ত।", "Filing or not filing — both are your decision."),
    tool: "complaint",
  },
  legal: {
    title: b("বিনামূল্যে আইনি পরামর্শ", "Free legal advice"),
    body: b("কোনো সিদ্ধান্তের আগে সরকারি আইনগত সহায়তা হেল্পলাইনে পরামর্শ নেওয়া যায়।", "Before deciding anything, you can get advice from the government legal aid helpline."),
    why: b("নিজের অধিকার ও পথগুলো জেনে সিদ্ধান্ত নেওয়া সহজ হয়।", "Knowing your rights and options makes deciding easier."),
    tool: "help",
  },
  support: {
    title: b("একজন মানুষের সাথে কথা বলুন", "Talk to a person"),
    body: b("প্রশিক্ষিত সহায়তাকারীরা ফোনে শুনতে ও পরের পথ দেখাতে পারেন।", "Trained helpers can listen on the phone and point to next steps."),
    why: b("এই পথে আপনাকে একা হাঁটতে হবে না।", "You don't have to walk this path alone."),
    tool: "help",
  },
  family: {
    title: b("কীভাবে পাশে থাকবেন", "How to be there for them"),
    body: b("বিশ্বাস করুন, দোষ দেবেন না, ফোন কেড়ে নেবেন না — সিদ্ধান্ত তাঁর হাতেই থাকুক।", "Believe them, don't blame, don't take their phone — keep decisions in their hands."),
    why: b("পাশে থাকা মানুষটির শান্ত সমর্থন সবচেয়ে বেশি কাজে লাগে।", "Calm support from someone close helps most."),
    tool: "family",
  },
  care: {
    title: b("নিজের মনের যত্ন", "Care for your mind"),
    body: b("মন খারাপ বা অস্থির লাগলে কারও সাথে কথা বলুন — প্রশিক্ষিত স্বেচ্ছাসেবকেরা শুনতে প্রস্তুত।", "If you feel low or restless, talk to someone — trained volunteers are ready to listen."),
    why: b("যা ঘটেছে তা ভারী — নিজের যত্ন নেওয়াও একটা ধাপ।", "What happened is heavy — caring for yourself is a step too."),
  },
};

export const MAX_STEPS = 6;

/** Build the plan for the confirmed types (empty = "something else / not sure"). */
export function buildPlan(types: AbuseType[], ctx: Context, resources: Resource[]): PlanStep[] {
  const byId = new Map(resources.map((r) => [r.id, r]));
  const needs: Need[] = [];
  const push = (n: Need) => !needs.includes(n) && needs.push(n);
  if (ctx.safety === "unsure" || ctx.safety === "danger") push("safe");
  for (const t of types) needsFor[t].forEach(push);
  if (!types.length) general.forEach(push);
  if (ctx.who === "other") {
    // helping someone else: coaching replaces the "talk to someone" step (same helpline)
    const i = needs.indexOf("support");
    if (i >= 0) needs.splice(i, 1);
    needs.splice(Math.min(1, needs.length), 0, "family");
  }
  if (ctx.age === "under18" && !needs.includes("support") && !needs.includes("family")) push("support");

  const steps: PlanStep[] = [];
  const usedRes = new Set<string>();
  for (const need of needs) {
    const resId = resourceFor(need, types, ctx);
    const r = byId.get(resId);
    if (!publishable(r) || usedRes.has(resId)) continue;
    if (r.adultsOnly && ctx.age === "under18") continue; // never route a minor to an adults-only service
    usedRes.add(resId);
    steps.push({ id: need, resId, ...copy[need] });
    if (steps.length >= MAX_STEPS) break;
  }
  return steps;
}

/** "More help for you": relevant library items not already in the plan. */
export function recommend(types: AbuseType[], ctx: Context, resources: Resource[], plan: PlanStep[], max = 4): Resource[] {
  const inPlan = new Set(plan.map((s) => s.resId));
  const wanted = new Set<string>(["nlaso", "helpline109", "care-counselling", "pcsw"]);
  if (types.some((t) => t === "leaked" || t === "sextortion" || t === "deepfake")) wanted.add(ctx.age === "under18" ? "takeitdown" : ctx.age === "adult" ? "stopncii" : "guide-removal");
  if (ctx.age === "under18") wanted.delete("guide-removal");
  if (types.includes("hacked")) ["guide-2sv", "cirt"].forEach((x) => wanted.add(x));
  if (ctx.age === "under18") wanted.add("childprot");
  return resources
    .filter((r) => wanted.has(r.id) && !inPlan.has(r.id) && publishable(r) && !(r.adultsOnly && ctx.age === "under18"))
    .filter((r) => !(ctx.age !== "adult" && r.id === "stopncii") && !(ctx.age !== "under18" && r.id === "takeitdown"))
    .slice(0, max);
}
