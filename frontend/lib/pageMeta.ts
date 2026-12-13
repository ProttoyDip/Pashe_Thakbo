import type { Metadata } from "next";

/**
 * Per-route names and descriptions, in Bangla and English (UI review item 5).
 * The browser tab is neutral on EVERY route (DESIGN.md §10): only the site name, "পাশে থাকবো" in Bangla and
 * "Pashe Thakbo" in English, never the page ("Emergency numbers", "Evidence log") that someone looking over her
 * shoulder could read. LocaleProvider keeps document.title in step after a language switch. Link previews (Open
 * Graph, descriptions) keep the page name: they are what she chooses to share.
 */
type Entry = { bn: string; en: string; dbn: string; den: string };

export const SITE = { bn: "পাশে থাকবো", en: "Pashe Thakbo" } as const;

export const pageMeta: Record<string, Entry> = {
  "/": { bn: "হোম", en: "Home", dbn: "অনলাইনে হয়রানির শিকার মানুষ ও তাদের পরিবারের জন্য বাংলা-প্রথম সহায়তা।", den: "Bangla-first help for people facing online abuse, and their families." },
  "/assistant": { bn: "বন্ধুর সাথে কথা", en: "Talk to Bondhu", dbn: "নিজের ভাষায় কী হয়েছে বলুন; বন্ধু পরের ধাপ দেখাবে।", den: "Tell Bondhu what happened in your own words and get the next steps." },
  "/emergency": { bn: "জরুরি নম্বর", en: "Emergency numbers", dbn: "৯৯৯, ১০৯, ১০৯৮, ১৬৬৯৯ ও সাইবার পুলিশের নম্বর, এক চাপে কল।", den: "999, 109, 1098, 16699 and the cyber police numbers, one tap to call." },
  "/help": { bn: "কীভাবে সাহায্য পাবেন", en: "How to get help", dbn: "ধাপে ধাপে সাহায্য পাওয়ার পথ।", den: "A step-by-step path to getting help." },
  "/legal": { bn: "আইন ও অধিকার", en: "Law and rights", dbn: "বাংলাদেশের আইনে আপনার অধিকার, সহজ ভাষায়, উৎসসহ।", den: "Your rights under Bangladeshi law, in plain language, with sources." },
  "/resources": { bn: "রিসোর্স", en: "Resources", dbn: "হেল্পলাইন, প্ল্যাটফর্ম গাইড ও নিজের যত্নের উপায়।", den: "Helplines, platform guides and self-care." },
  "/evidence": { bn: "প্রমাণ সংরক্ষণ", en: "Evidence log", dbn: "ফাইল ফোনেই থাকে; তারিখ ও ডিজিটাল ছাপ দিয়ে প্রমাণের তালিকা বানান।", den: "Files stay on your phone; build an evidence list from dates and fingerprints." },
  "/takedown": { bn: "কনটেন্ট সরানো", en: "Take content down", dbn: "ফেসবুক, ইনস্টাগ্রাম ও অন্যান্য প্ল্যাটফর্ম থেকে কনটেন্ট সরানোর উপায়।", den: "How to get content removed from Facebook, Instagram and other platforms." },
  "/family": { bn: "পরিবারের জন্য", en: "For families", dbn: "সন্তান বা প্রিয়জন বিপদে পড়লে কীভাবে পাশে থাকবেন।", den: "How to stand by a child or loved one facing online abuse." },
  "/awareness": { bn: "সচেতনতা কেন্দ্র", en: "Awareness centre", dbn: "অনলাইন হয়রানি চেনা ও প্রতিরোধের উপায়।", den: "Recognising and preventing online abuse." },
  "/about": { bn: "আমাদের সম্পর্কে", en: "About us", dbn: "Team Last_Call ও পাশে থাকবো প্রকল্পের কথা।", den: "About Team Last_Call and the Pashe Thakbo project." },
  "/privacy": { bn: "গোপনীয়তা নীতি", en: "Privacy policy", dbn: "আপনার লেখা কোথাও জমা থাকে না; কী পাঠানো হয় আর কী হয় না।", den: "Nothing you write is stored; what is sent and what is not." },
  "/safety": { bn: "নিরাপত্তা নির্দেশিকা", en: "Safety guide", dbn: "এই সাইট নিরাপদে ব্যবহারের উপায়, দ্রুত বের হওয়াসহ।", den: "Using this site safely, including the quick exit." },
  "/selfcheck": { bn: "নিজেকে যাচাই", en: "Self-check", dbn: "কয়েকটি প্রশ্নে বুঝে নিন কী ঘটছে।", den: "A few questions to understand what is happening." },
  "/case": { bn: "কেস ফাইল", en: "Case file", dbn: "ঘটনার সময়রেখা, প্রমাণ ও অভিযোগের খসড়া এক জায়গায়।", den: "Timeline, evidence and a complaint draft in one place." },
  "/next-step": { bn: "পরের ধাপ", en: "Next step", dbn: "এখন কী করবেন, ধাপে ধাপে।", den: "What to do now, step by step." },
  "/bystander": { bn: "অন্য কারো জন্য", en: "Helping someone else", dbn: "বন্ধু বা পরিচিত কেউ বিপদে থাকলে কী করবেন।", den: "What to do when a friend is being abused online." },
  "/coach": { bn: "বাবা-মায়ের অনুশীলন", en: "Parent practice", dbn: "সন্তানের সাথে কথা বলার অনুশীলন।", den: "Practise talking with your child." },
  "/device-safety": { bn: "ফোনের নিরাপত্তা", en: "Phone safety", dbn: "ফোন ও অ্যাকাউন্ট নিরাপদ রাখার ধাপ।", den: "Steps to secure your phone and accounts." },
  "/start": { bn: "শুরু করুন", en: "Get started", dbn: "আপনার জন্য সঠিক পথ বেছে নিন।", den: "Choose the right path for you." },
};

/** The tab title: the site name only, whatever the route. */
export function titleFor(lang: "bn" | "en"): string {
  return SITE[lang];
}

/** Server metadata for a route: Bangla title, bilingual description, Open Graph in bn with en as the alternate. */
export function metaFor(path: string): Metadata {
  const e = pageMeta[path];
  const title = e ? `${e.bn} | ${SITE.bn}` : SITE.bn; // link previews only
  const description = e ? `${e.dbn} ${e.den}` : undefined;
  return {
    title: { absolute: titleFor("bn") },
    description,
    openGraph: { title, description, siteName: SITE.bn, locale: "bn_BD", alternateLocale: ["en_US"], type: "website" },
    twitter: { card: "summary", title, description },
  };
}
