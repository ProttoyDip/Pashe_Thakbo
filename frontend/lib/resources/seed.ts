import type { Bi, Source } from "@/lib/legal/types";
import type { Collection, Platform, Resource } from "./types";

/**
 * Team-checked seed for the Resources page (general practical guidance, public sources, checked on
 * CHECKED). Helplines and legal services are NOT duplicated here — they come from the verified legal
 * library (see ./library.ts). Items we could not confirm stay "under_review" and render as a notice.
 */
export const CHECKED = "2026-12-06";
const TEAM: Bi = { bn: "পাশে থাকবো দল · বিশেষজ্ঞ পর্যালোচনা বাকি", en: "Pashe Thakbo team · expert review pending" };
const g = { status: "general" as const, checkedOn: CHECKED, reviewedBy: TEAM };
const b = (bn: string, en: string): Bi => ({ bn, en });

const S = {
  bdPortal: { authority: b("বাংলাদেশ জাতীয় তথ্য বাতায়ন — জরুরি সেবা নম্বর", "Bangladesh National Portal — emergency service numbers"), url: "https://bangladesh.gov.bd/" },
  cirt: { authority: b("বিজিডি ই-গভ সার্ট (বাংলাদেশ কম্পিউটার কাউন্সিল)", "BGD e-GOV CIRT (Bangladesh Computer Council)"), url: "https://www.cirt.gov.bd/" },
  kaanPeteRoi: { authority: b("কান পেতে রই (অফিসিয়াল হেল্পলাইন পাতা)", "Kaan Pete Roi (official helpline page)"), url: "https://kaanpeteroi.org/helpline-service/" },
  daily999: { authority: b("দ্য ডেইলি স্টার (নভেম্বর ২০২৫)", "The Daily Star (November 2025)"), url: "https://www.thedailystar.net/supplements/16-days-activism-2025/news/when-danger-strikes-where-can-women-turn-4042526" },
  pcsw: { authority: b("বাংলাদেশ পুলিশ — জাতীয় তথ্য বাতায়ন", "Bangladesh Police — national portal"), url: "https://police.portal.gov.bd/site/page/e0c99d75-d7fc-4ccd-9023-a69df169c483" },
  stopncii: { authority: b("স্টপএনসিআইআই", "StopNCII.org"), url: "https://stopncii.org" },
  takeItDown: { authority: b("টেক ইট ডাউন (এনসিএমইসি)", "Take It Down (NCMEC)"), url: "https://takeitdown.ncmec.org" },
  fbHelp: { authority: b("ফেসবুক সহায়তা কেন্দ্র", "Facebook Help Centre"), url: "https://www.facebook.com/help" },
  fbHacked: { authority: b("ফেসবুক — হ্যাক হওয়া অ্যাকাউন্ট উদ্ধার", "Facebook — hacked account recovery"), url: "https://www.facebook.com/hacked" },
  google2sv: { authority: b("গুগল অ্যাকাউন্ট সহায়তা", "Google Account Help"), url: "https://support.google.com/accounts/answer/185839" },
  androidFind: { authority: b("অ্যান্ড্রয়েড সহায়তা", "Android Help"), url: "https://support.google.com/android/answer/6160491" },
  instagram: { authority: b("ইনস্টাগ্রাম সহায়তা কেন্দ্র", "Instagram Help Centre"), url: "https://help.instagram.com" },
  messenger: { authority: b("মেসেঞ্জার সহায়তা কেন্দ্র", "Messenger Help Centre"), url: "https://www.facebook.com/help/messenger-app" },
  whatsapp: { authority: b("হোয়াটসঅ্যাপ সহায়তা কেন্দ্র", "WhatsApp Help Centre"), url: "https://faq.whatsapp.com" },
  tiktok: { authority: b("টিকটক সহায়তা কেন্দ্র", "TikTok Help Centre"), url: "https://support.tiktok.com" },
  youtube: { authority: b("ইউটিউব সহায়তা", "YouTube Help"), url: "https://support.google.com/youtube" },
  telegram: { authority: b("টেলিগ্রাম প্রশ্নোত্তর", "Telegram FAQ"), url: "https://telegram.org/faq" },
  x: { authority: b("এক্স সহায়তা কেন্দ্র", "X Help Centre"), url: "https://help.x.com" },
} satisfies Record<string, Source>;

/* ---------------------------------------------------------------- resources */

export const seedResources: Resource[] = [
  {
    id: "emergency-999", kind: "helpline", cats: ["emergency"], ...g, source: S.daily999,
    title: b("জাতীয় জরুরি সেবা ৯৯৯", "National emergency service 999"),
    summary: b("তাৎক্ষণিক বিপদে ফোন করুন — নারী, শিশু বা তাদের পক্ষে যে কেউ ফোন করতে পারেন।", "Call in immediate danger — women, children or anyone on their behalf can call."),
    forWhom: b("যে কেউ, যিনি এখনই বিপদে আছেন বা কাউকে বিপদে দেখছেন।", "Anyone in danger right now, or seeing someone in danger."),
    steps: [b("শান্ত থেকে আপনার অবস্থান জানান।", "Stay calm and say where you are."), b("কী ঘটছে সংক্ষেপে বলুন।", "Briefly say what is happening.")],
    safety: [b("নিরাপদ জায়গায় না থাকলে আগে সরে যান, তারপর ফোন করুন।", "If you are not somewhere safe, move first, then call.")],
    keywords: "999 emergency jorur bipod police জরুরি বিপদ পুলিশ",
  },
  {
    id: "stopncii", kind: "service", cats: ["removal"], audience: ["self", "family", "helper"], adultsOnly: true, ...g, source: S.stopncii,
    title: b("স্টপএনসিআইআই — অন্তরঙ্গ ছবি ছড়ানো ঠেকানো", "StopNCII — stop intimate images spreading"),
    summary: b("১৮ বছর বা তার বেশি বয়সীদের জন্য। আপনার ফোনেই ছবির একটি ডিজিটাল ছাপ (হ্যাশ) তৈরি হয়; ছবি নিজে কোথাও পাঠাতে হয় না।", "For people aged 18+. A digital fingerprint (hash) is made on your own device; the image itself is not uploaded."),
    forWhom: b("প্রাপ্তবয়স্ক, যার অন্তরঙ্গ ছবি ছড়ানো হয়েছে বা ছড়ানোর ভয় আছে।", "Adults whose intimate images were shared, or may be."),
    steps: [b("স্টপএনসিআইআই-এর ওয়েবসাইটে কেস শুরু করুন।", "Start a case on the StopNCII website."), b("নিজের ফোন বা কম্পিউটারে ছবি বেছে নিন — হ্যাশ তৈরি হবে।", "Select the image on your own device — a hash is created."), b("কেস নম্বর নিরাপদে লিখে রাখুন।", "Keep your case number somewhere safe.")],
    prepare: [b("যে ছবি বা ভিডিও নিয়ে চিন্তা, তা আপনার ডিভাইসে থাকা দরকার।", "The image or video needs to be on your device.")],
    safety: [b("অংশীদার প্ল্যাটফর্মগুলো মিল খুঁজে ব্যবস্থা নিতে পারে — তবে সব জায়গা থেকে সরানোর নিশ্চয়তা নেই।", "Partner platforms can look for matches and act — removal everywhere is not guaranteed.")],
    related: ["guide-removal", "guide-evidence"], tools: ["takedown", "evidence"],
    keywords: "chobi soran remove intimate image photo video ncii stop ছবি সরানো অন্তরঙ্গ ভিডিও",
  },
  {
    id: "takeitdown", kind: "service", cats: ["removal", "child"], audience: ["minor", "family", "helper"], ...g, source: S.takeItDown,
    title: b("টেক ইট ডাউন — ১৮ বছরের কম বয়সে তোলা ছবি", "Take It Down — images taken under 18"),
    summary: b("১৮ বছরের কম বয়সে তোলা অন্তরঙ্গ ছবি বা ভিডিওর জন্য। ছবি পাঠাতে হয় না — ডিভাইসেই ডিজিটাল ছাপ তৈরি হয়।", "For intimate images or videos taken under 18. Nothing is uploaded — a digital fingerprint is made on the device."),
    forWhom: b("১৮ বছরের কম বয়সী, অথবা ১৮-র আগে তোলা ছবি নিয়ে চিন্তিত প্রাপ্তবয়স্ক; বা তাদের পক্ষে বিশ্বস্ত কেউ।", "Under-18s, adults worried about images taken before 18, or a trusted person helping them."),
    steps: [b("টেক ইট ডাউন ওয়েবসাইটে যান।", "Go to the Take It Down website."), b("ডিভাইসে ছবি বেছে নিন — ছাপ তৈরি হবে।", "Select the image on the device — a fingerprint is created."), b("সম্ভব হলে বিশ্বস্ত বড় কাউকে পাশে রাখুন।", "If you can, have a trusted adult with you.")],
    safety: [b("অংশগ্রহণকারী প্ল্যাটফর্মই শুধু এই ছাপ ব্যবহার করে — সব জায়গা থেকে সরানোর নিশ্চয়তা নেই।", "Only participating platforms use the fingerprint — removal everywhere is not guaranteed.")],
    related: ["guide-removal"], tools: ["takedown"],
    keywords: "child minor teen chobi soran remove take it down শিশু কিশোর ছবি সরানো",
  },
  /* ---------------------------------------------------------------- guides */
  {
    id: "guide-evidence", kind: "guide", cats: ["evidence", "helper"], ...g, source: S.pcsw,
    title: b("প্রমাণ সংরক্ষণ", "Preserving evidence"),
    summary: b("স্ক্রিনশট, লিংক, তারিখ আর সময় — পরে অভিযোগ বা রিপোর্টে কাজে লাগে।", "Screenshots, links, dates and times — useful later for complaints or reports."),
    forWhom: b("যিনি পরে অভিযোগ বা রিপোর্ট করতে চাইতে পারেন।", "Anyone who may want to complain or report later."),
    steps: [b("মেসেজ, পোস্ট বা প্রোফাইলের স্ক্রিনশট নিন — তারিখ ও সময় যেন দেখা যায়।", "Screenshot messages, posts or profiles — with the date and time visible."), b("প্রোফাইল ও পোস্টের লিংক কপি করে রাখুন।", "Copy the links of the profile and posts."), b("মূল মেসেজ মুছবেন না।", "Don't delete the original messages."), b("কপি আলাদা নিরাপদ জায়গায় রাখুন।", "Keep a copy somewhere separate and safe.")],
    prepare: [b("ফোনে যথেষ্ট জায়গা আর একটি নিরাপদ ফোল্ডার।", "Space on your phone and a safe folder.")],
    safety: [b("কেউ আপনার ফোন দেখলে ঝুঁকি থাকলে প্রমাণ এমন জায়গায় রাখুন যা শুধু আপনি খুলতে পারেন।", "If someone may check your phone, keep evidence where only you can open it.")],
    related: ["guide-pcsw"], tools: ["evidence"],
    keywords: "proman screenshot evidence link proof প্রমাণ স্ক্রিনশট লিংক",
  },
  {
    id: "guide-removal", kind: "guide", cats: ["removal"], ...g, source: S.stopncii,
    title: b("অনাকাঙ্ক্ষিত ছবি সরানো", "Removing unwanted images"),
    summary: b("প্ল্যাটফর্মে রিপোর্ট আর ডিজিটাল ছাপ সেবা — দুই পথেই চেষ্টা করা যায়।", "Platform reports and fingerprint services — you can try both."),
    steps: [b("আগে প্রমাণ রাখুন (স্ক্রিনশট ও লিংক)।", "Keep evidence first (screenshots and links)."), b("যে প্ল্যাটফর্মে আছে, সেখানে রিপোর্ট করুন।", "Report it on the platform where it appears."), b("১৮+ হলে স্টপএনসিআইআই, ১৮-র কম বয়সে তোলা হলে টেক ইট ডাউন।", "18+: StopNCII; taken under 18: Take It Down.")],
    safety: [b("রিপোর্ট করলেই সরানো হবে — এমন নিশ্চয়তা নেই; তবু চেষ্টা করা অর্থবহ।", "Reporting does not guarantee removal — it is still worth doing.")],
    related: ["stopncii", "takeitdown", "guide-evidence"], tools: ["takedown"],
    keywords: "chobi soran remove photo video delete ছবি সরানো মুছে ফেলা",
  },
  {
    id: "guide-recovery", kind: "guide", cats: ["account"], ...g, source: S.fbHacked,
    title: b("হ্যাক হওয়া অ্যাকাউন্ট উদ্ধার", "Recovering a hacked account"),
    summary: b("প্ল্যাটফর্মের উদ্ধার পাতা থেকে শুরু করুন, তারপর পাসওয়ার্ড বদলান।", "Start from the platform's recovery page, then change your password."),
    steps: [b("প্ল্যাটফর্মের হ্যাক হওয়া অ্যাকাউন্টের পাতায় যান।", "Open the platform's hacked-account page."), b("নির্দেশনা মেনে অ্যাকাউন্ট ফিরিয়ে নিন।", "Follow the steps to get the account back."), b("নতুন শক্ত পাসওয়ার্ড দিন ও দুই ধাপের যাচাই চালু করুন।", "Set a new strong password and turn on two-step verification."), b("পরিচিতদের জানান যেন সন্দেহজনক মেসেজে সাড়া না দেয়।", "Warn contacts not to reply to suspicious messages.")],
    related: ["guide-2sv"], tools: ["evidence"],
    keywords: "hack hacked account recover uddhar হ্যাক অ্যাকাউন্ট উদ্ধার পাসওয়ার্ড password",
  },
  {
    id: "guide-2sv", kind: "guide", cats: ["account"], ...g, source: S.google2sv,
    title: b("দুই ধাপের যাচাই", "Two-step verification"),
    summary: b("পাসওয়ার্ডের সঙ্গে আরেকটি ধাপ — অন্য কেউ ঢুকতে চাইলে কঠিন হয়।", "A second step on top of your password — makes it harder for anyone else to get in."),
    steps: [b("অ্যাকাউন্টের নিরাপত্তা সেটিংসে যান।", "Open your account's security settings."), b("দুই ধাপের যাচাই চালু করুন।", "Turn on two-step verification."), b("ব্যাকআপ কোড নিরাপদে লিখে রাখুন।", "Write down backup codes and keep them safe.")],
    related: ["guide-recovery", "guide-social"],
    keywords: "2fa two step verification otp code duita dhap দুই ধাপ যাচাই কোড",
  },
  {
    id: "guide-fake", kind: "guide", cats: ["report"], ...g, source: S.fbHelp,
    title: b("ভুয়া প্রোফাইল রিপোর্ট", "Reporting a fake profile"),
    summary: b("আপনার নাম বা ছবি দিয়ে খোলা অ্যাকাউন্ট প্ল্যাটফর্মে রিপোর্ট করা যায়।", "Accounts using your name or photos can be reported to the platform."),
    steps: [b("প্রোফাইলের লিংক ও স্ক্রিনশট রাখুন।", "Keep the profile link and screenshots."), b("প্রোফাইলের মেনু থেকে রিপোর্ট বেছে নিন।", "Choose Report from the profile menu."), b("‘আমার ভান করছে’ ধরনের কারণ বেছে নিন।", "Pick a reason like ‘pretending to be me’."), b("বন্ধুদেরও রিপোর্ট করতে বলতে পারেন।", "You can ask friends to report it too.")],
    related: ["guide-evidence"], tools: ["takedown"],
    keywords: "fake profile vua impersonation report ভুয়া প্রোফাইল রিপোর্ট",
  },
  {
    id: "guide-phone", kind: "guide", cats: ["account"], ...g, source: S.androidFind,
    title: b("ফোন ও অবস্থানের নিরাপত্তা", "Phone and location security"),
    summary: b("হারানো ফোন খোঁজা, লক বা মুছে ফেলা — আর অবস্থান কে দেখছে তা জানা।", "Find, lock or erase a lost phone — and know who can see your location."),
    steps: [b("ফোনে স্ক্রিন লক চালু রাখুন।", "Keep a screen lock on your phone."), b("লোকেশন শেয়ারিং কার সঙ্গে চালু আছে দেখে নিন।", "Check who your location is shared with."), b("হারালে ‘ফাইন্ড মাই ডিভাইস’ দিয়ে লক বা মুছে ফেলুন।", "If lost, lock or erase it with Find My Device.")],
    keywords: "phone location gps lost track lock ফোন অবস্থান লোকেশন",
  },
  {
    id: "guide-pcsw", kind: "guide", cats: ["report", "legal"], ...g, source: S.pcsw,
    title: b("পুলিশ সাইবার সাপোর্ট ফর উইমেন-এ অভিযোগের প্রস্তুতি", "Preparing a complaint to Police Cyber Support for Women"),
    summary: b("হটলাইন, ইমেইল বা ফেসবুক পাতায় অভিযোগ করা যায় — আগে প্রমাণ গুছিয়ে নিন।", "Complain by hotline, email or Facebook page — organise your evidence first."),
    steps: [b("ঘটনার সংক্ষিপ্ত বিবরণ লিখুন।", "Write a short account of what happened."), b("স্ক্রিনশট ও লিংকের তালিকা তৈরি করুন।", "List your screenshots and links."), b("সুবিধামতো মাধ্যমে যোগাযোগ করুন।", "Contact them through whichever channel suits you.")],
    safety: [b("পরিচয় গোপন রাখতে চাইলে শুরুতেই বলুন।", "Say at the start if you want your identity kept private.")],
    related: ["guide-evidence"], tools: ["legal", "evidence"],
    keywords: "pcsw police complaint ovijog অভিযোগ পুলিশ সাইবার",
  },
  {
    id: "guide-privacy", kind: "guide", cats: ["account"], ...g, source: S.fbHelp,
    title: b("গোপনীয়তা সুরক্ষা", "Protecting your privacy"),
    summary: b("কে আপনার পোস্ট, ছবি ও তথ্য দেখতে পারে — তা সীমিত করুন।", "Limit who can see your posts, photos and details."),
    steps: [b("প্রাইভেসি সেটিংসে পোস্ট কে দেখবে ঠিক করুন।", "In privacy settings, choose who sees your posts."), b("ফোন নম্বর ও ঠিকানা প্রোফাইল থেকে লুকান।", "Hide your phone number and address from your profile."), b("অচেনা ফলোয়ার সরিয়ে দিন।", "Remove followers you don't know.")],
    keywords: "privacy setting gopon তথ্য গোপনীয়তা প্রাইভেসি",
  },
  {
    id: "guide-social", kind: "guide", cats: ["account"], ...g, source: S.fbHelp,
    title: b("সামাজিক মাধ্যমের নিরাপত্তা", "Social media security"),
    summary: b("সন্দেহজনক লিংক, লগইন সতর্কতা আর অচেনা ডিভাইস — নিয়মিত দেখে নিন।", "Suspicious links, login alerts and unknown devices — check regularly."),
    steps: [b("লগইন সতর্কতা চালু করুন।", "Turn on login alerts."), b("অচেনা ডিভাইস থেকে লগআউট করুন।", "Log out of devices you don't recognise."), b("সন্দেহজনক লিংকে চাপবেন না।", "Don't tap suspicious links.")],
    related: ["guide-2sv"],
    keywords: "social media security login alert নিরাপত্তা সামাজিক মাধ্যম",
  },
  {
    id: "gov-333", kind: "helpline", cats: ["report", "family"], audience: ["self", "family", "helper"], ...g, source: S.bdPortal,
    title: b("জাতীয় হেল্পলাইন ৩৩৩", "National helpline 333"),
    summary: b("সরকারি তথ্য ও সেবার জাতীয় নম্বর — কোন সেবা কোথায় পাবেন, জানতে ফোন করুন।", "The national number for government information and services — call to find out which service to go to."),
    phone: "333",
    safety: [b("এখনই বিপদে থাকলে ৯৯৯-এ কল করুন।", "If you are in danger right now, call 999.")],
    keywords: "333 government info sorkari tottho sheba সরকারি তথ্য সেবা হেল্পলাইন helpline",
  },
  {
    id: "cirt", kind: "service", cats: ["account", "report", "evidence"], audience: ["self", "family", "helper"], ...g, source: S.cirt,
    title: b("বিজিডি ই-গভ সার্ট — সাইবার ঘটনা রিপোর্ট", "BGD e-GOV CIRT — report a cyber incident"),
    summary: b("সরকারি সাইবার নিরাপত্তা দল। হ্যাকিং, অননুমোদিত প্রবেশ, ফিশিং বা তথ্য ফাঁসের মতো ঘটনা অনলাইন ফর্মে জানানো যায়।", "The government cyber security team. Incidents like hacking, unauthorised access, phishing or data leaks can be reported through an online form."),
    phone: "+880 2 55007183",
    actionUrl: "https://www.cirt.gov.bd/report-incident",
    steps: [b("‘রিপোর্ট ইনসিডেন্ট’ ফর্ম খুলুন এবং ‘ব্যক্তি’ হিসেবে বেছে নিন।", "Open the ‘Report Incident’ form and choose ‘Individual’."), b("ঘটনার ধরন, তারিখ আর কী প্রভাবিত হয়েছে তা লিখুন।", "Add the type of incident, the date and what was affected."), b("প্রমাণ থাকলে একটি জিপ ফাইলে যুক্ত করুন।", "Attach any evidence in a single zip file.")],
    prepare: [b("স্ক্রিনশট, লিংক ও তারিখ আগে থেকে গুছিয়ে রাখুন।", "Gather screenshots, links and dates first.")],
    keywords: "cirt cyber hack hacked phishing data leak সাইবার হ্যাক ফিশিং তথ্য ফাঁস report incident",
  },
  /* ---------------------------------------------------------------- care */
  {
    id: "care-counselling", kind: "service", cats: ["care", "helper"], audience: ["self", "family", "helper"], ...g, source: S.kaanPeteRoi,
    title: b("কান পেতে রই — মানসিক সহায়তা হেল্পলাইন", "Kaan Pete Roi — emotional support helpline"),
    summary: b("প্রশিক্ষিত স্বেচ্ছাসেবকেরা মন দিয়ে শোনেন। মন খারাপ, একা লাগা বা আত্মহত্যার চিন্তা — যেকোনো কথা বলা যায়।", "Trained volunteers listen. You can talk about feeling low, lonely or having suicidal thoughts."),
    phone: "09612-119911",
    hours: b("প্রতিদিন বিকেল ৩টা – রাত ৩টা (কোনো ছুটি নেই)", "Every day, 3 pm – 3 am (no holidays)"),
    safety: [b("এখনই বিপদে থাকলে ৯৯৯-এ কল করুন।", "If you are in danger right now, call 999.")],
    keywords: "mental health counselling mon মানসিক কাউন্সেলিং kaan pete roi suicide আত্মহত্যা emotional",
  },
];

/* ---------------------------------------------------------------- platforms */

const tapReport = (where: Bi): Bi[] => [
  where,
  b("‘রিপোর্ট’ বেছে নিন।", "Choose ‘Report’."),
  b("সবচেয়ে মিলে যাওয়া কারণ বেছে নিন ও জমা দিন।", "Pick the closest reason and submit."),
];
const menu = b("পোস্ট, মেসেজ বা প্রোফাইলের পাশে তিন-বিন্দু মেনুতে চাপুন।", "Tap the three-dot menu next to the post, message or profile.");

export const seedPlatforms: Platform[] = [
  { id: "facebook", icon: "ThumbsUp", ...g, source: S.fbHelp, name: b("ফেসবুক", "Facebook"), desc: b("পোস্ট, ছবি, প্রোফাইল বা কমেন্ট রিপোর্ট", "Report posts, photos, profiles or comments"), steps: tapReport(menu) },
  { id: "instagram", icon: "Camera", ...g, source: S.instagram, name: b("ইনস্টাগ্রাম", "Instagram"), desc: b("পোস্ট, রিল, স্টোরি বা অ্যাকাউন্ট রিপোর্ট", "Report posts, reels, stories or accounts"), steps: tapReport(menu) },
  { id: "messenger", icon: "MessageCircle", ...g, source: S.messenger, name: b("মেসেঞ্জার", "Messenger"), desc: b("মেসেজ বা কথোপকথন রিপোর্ট", "Report messages or conversations"), steps: tapReport(b("কথোপকথনে ব্যক্তির নামে চাপুন।", "Tap the person's name in the conversation.")) },
  { id: "whatsapp", icon: "Phone", ...g, source: S.whatsapp, name: b("হোয়াটসঅ্যাপ", "WhatsApp"), desc: b("নম্বর রিপোর্ট ও ব্লক", "Report and block a number"), steps: tapReport(b("চ্যাট খুলে ওপরে নাম বা নম্বরে চাপুন।", "Open the chat and tap the name or number at the top.")) },
  { id: "tiktok", icon: "Music", ...g, source: S.tiktok, name: b("টিকটক", "TikTok"), desc: b("ভিডিও, কমেন্ট বা অ্যাকাউন্ট রিপোর্ট", "Report videos, comments or accounts"), steps: tapReport(b("ভিডিওতে ‘শেয়ার’ বা প্রোফাইলের মেনুতে চাপুন।", "Tap ‘Share’ on the video or the profile menu.")) },
  { id: "youtube", icon: "Play", ...g, source: S.youtube, name: b("ইউটিউব", "YouTube"), desc: b("ভিডিও বা কমেন্ট রিপোর্ট", "Report videos or comments"), steps: tapReport(b("ভিডিওর নিচে তিন-বিন্দু মেনুতে চাপুন।", "Tap the three-dot menu under the video.")) },
  { id: "telegram", icon: "Send", ...g, source: S.telegram, name: b("টেলিগ্রাম", "Telegram"), desc: b("মেসেজ, চ্যানেল বা গ্রুপ রিপোর্ট", "Report messages, channels or groups"), steps: tapReport(b("মেসেজে চেপে ধরে রাখুন, বা চ্যানেলের মেনু খুলুন।", "Press and hold the message, or open the channel menu.")) },
  { id: "imo", icon: "Video", status: "under_review", name: b("ইমো", "Imo"), desc: b("রিপোর্টের অফিসিয়াল নির্দেশনা যাচাই চলছে", "Official reporting guidance is being checked"), steps: [] },
  { id: "x", icon: "AtSign", ...g, source: S.x, name: b("এক্স (টুইটার)", "X (Twitter)"), desc: b("পোস্ট বা অ্যাকাউন্ট রিপোর্ট", "Report posts or accounts"), steps: tapReport(menu) },
];

/* ---------------------------------------------------------------- collections */

export const seedCollections: Collection[] = [
  { id: "first", title: b("অনলাইন হয়রানির পর প্রথম পদক্ষেপ", "First steps after online harassment"), desc: b("প্রমাণ রাখা, রিপোর্ট আর সহায়তা", "Keep evidence, report, get support"), items: ["guide-evidence", "guide-fake", "pcsw", "emergency-999"] },
  { id: "accounts", title: b("সামাজিক মাধ্যমের অ্যাকাউন্ট সুরক্ষা", "Protecting your social media accounts"), desc: b("উদ্ধার, দুই ধাপের যাচাই, গোপনীয়তা", "Recovery, two-step verification, privacy"), items: ["guide-recovery", "guide-2sv", "guide-privacy", "guide-social"] },
  { id: "images", title: b("অনাকাঙ্ক্ষিত অন্তরঙ্গ ছবি সরানো", "Removing unwanted intimate images"), desc: b("বয়স অনুযায়ী সঠিক সেবা", "The right service for your age"), items: ["guide-removal", "stopncii", "takeitdown"] },
  { id: "support", title: b("বন্ধু বা পরিবারের পাশে থাকা", "Supporting a friend or family member"), desc: b("শোনা, সাহায্য, সঠিক সেবা", "Listening, helping, the right services"), items: ["helpline109", "guide-evidence", "guide-removal"] },
  { id: "young", title: b("শিশু ও কিশোরদের জন্য সহায়তা", "Help for children and teenagers"), desc: b("১৮ বছরের কম বয়সীদের জন্য সেবা", "Services for under-18s"), items: ["childprot", "takeitdown"] },
  { id: "legal", title: b("আইনি সহায়তার জন্য প্রস্তুতি", "Preparing to speak with legal aid"), desc: b("বিনামূল্যে পরামর্শ ও প্রস্তুতি", "Free advice and preparation"), items: ["nlaso", "blast", "ask", "guide-pcsw"] },
];
