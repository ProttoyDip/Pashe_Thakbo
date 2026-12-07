import type { Bi, FaqAnswer, LegalDocument, LegalEntry, LegalLibrary, LegalService, Source } from "./types";

/**
 * Seed library: general, practical guidance checked by the Pashe Thakbo team against public
 * sources on CHECKED (web check, December 2026). It deliberately contains NO legal interpretation —
 * no section numbers, penalties or guarantees. Status "general" = shown with a "general info"
 * badge and "lawyer review pending". The lawyer-verified Supabase library replaces this when
 * connected (see ./library.ts). Items we could not confirm stay "under_review".
 */
const CHECKED = "2026-12-06";
const TEAM: Bi = { bn: "পাশে থাকবো দল · আইনজীবীর পর্যালোচনা বাকি", en: "Pashe Thakbo team · lawyer review pending" };

const S = {
  pcsw: { authority: { bn: "বাংলাদেশ পুলিশ — জাতীয় তথ্য বাতায়ন", en: "Bangladesh Police — national portal" }, url: "https://police.portal.gov.bd/site/page/e0c99d75-d7fc-4ccd-9023-a69df169c483" },
  askLegalAid: { authority: { bn: "আইন ও সালিশ কেন্দ্র — অফিসিয়াল ওয়েবসাইট", en: "Ain o Salish Kendra — official website" }, url: "https://www.askbd.org/ask/2018/01/29/legal-aid/" },
  dailyStar109: { authority: { bn: "দ্য ডেইলি স্টার (নভেম্বর ২০২৫)", en: "The Daily Star (November 2025)" }, url: "https://www.thedailystar.net/supplements/16-days-activism-2025/news/when-danger-strikes-where-can-women-turn-4042526" },
  pcswNews: { authority: { bn: "দ্য ডেইলি স্টার", en: "The Daily Star" }, url: "https://online-d11.thedailystar.net/country/news/police-open-cell-help-female-victims-cybercrimes-1995849" },
  stopncii: { authority: { bn: "স্টপএনসিআইআই", en: "StopNCII.org" }, url: "https://stopncii.org" },
  takeItDown: { authority: { bn: "টেক ইট ডাউন (এনসিএমইসি)", en: "Take It Down (NCMEC)" }, url: "https://takeitdown.ncmec.org" },
  fbHelp: { authority: { bn: "ফেসবুক সহায়তা কেন্দ্র", en: "Facebook Help Centre" }, url: "https://www.facebook.com/help" },
  fbHacked: { authority: { bn: "ফেসবুক — হ্যাক হওয়া অ্যাকাউন্ট উদ্ধার", en: "Facebook — hacked account recovery" }, url: "https://www.facebook.com/hacked" },
  nlasoNews: { authority: { bn: "বাসস (জাতীয় আইনগত সহায়তা প্রদান সংস্থার বিজ্ঞপ্তি)", en: "BSS (NLASO notice)" }, url: "https://b.bssnews.net/news/333144" },
  blast: { authority: { bn: "ব্লাস্ট", en: "BLAST" }, url: "https://blast.org.bd/?p=5558" },
  childLine: { authority: { bn: "চাইল্ড হেল্পলাইন ইন্টারন্যাশনাল", en: "Child Helpline International" }, url: "https://childhelplineinternational.org/bangladesh-bangladesh-child-helpline-1098/" },
  bdlaws: { authority: { bn: "আইন ও বিচার বিভাগ — বাংলাদেশ আইন পোর্টাল", en: "Law and Justice Division — Laws of Bangladesh" }, url: "https://bdlaws.minlaw.gov.bd/" },
  pornAct: { authority: { bn: "আইন ও বিচার বিভাগ — বাংলাদেশ আইন পোর্টাল", en: "Law and Justice Division — Laws of Bangladesh" }, url: "https://bdlaws.minlaw.gov.bd/act-details-1091.html" },
  evidenceAct: { authority: { bn: "আইন ও বিচার বিভাগ — বাংলাদেশ আইন পোর্টাল", en: "Law and Justice Division — Laws of Bangladesh" }, url: "https://bdlaws.minlaw.gov.bd/act-1416.html" },
  pdpo: { authority: { bn: "প্রথম আলো (গেজেট প্রকাশের সংবাদ)", en: "Prothom Alo (gazette report)" }, url: "https://en.prothomalo.com/bangladesh/government/teeopu4dfv" },
  cyberOrd: { authority: { bn: "প্রথম আলো (গেজেট প্রকাশের সংবাদ)", en: "Prothom Alo (gazette report)" }, url: "https://en.prothomalo.com/bangladesh/government/5gj5obvmuw" },
} satisfies Record<string, Source>;

const g = { status: "general" as const, checkedOn: CHECKED, reviewedBy: TEAM };

const entries: LegalEntry[] = [
  // ——— the twelve topics ———
  { id: "t-sextortion", topicIds: ["sextortion"], audience: "all", ...g, source: S.pcsw,
    title: { bn: "ব্ল্যাকমেইলের মুখে প্রথম করণীয়", en: "First steps when being blackmailed" },
    claim: { bn: "টাকা, আরও ছবি বা কিছুই পাঠাবেন না — দাবি মানলে সাধারণত দাবি আরও বাড়ে। কথোপকথন, প্রোফাইলের লিংক আর তারিখের স্ক্রিনশট রেখে অ্যাকাউন্টটি ব্লক ও রিপোর্ট করুন। নারীরা পুলিশ সাইবার সাপোর্ট ফর উইমেন-এর হটলাইন, ইমেইল বা ফেসবুক পাতায় অভিযোগ জানাতে পারেন।", en: "Don't send money, more images or anything else — giving in usually brings more demands. Screenshot the chat, profile link and dates, then block and report the account. Women can complain to Police Cyber Support for Women by hotline, email or its Facebook page." } },
  { id: "t-sextortion-u18", topicIds: ["sextortion", "ncii", "deepfake", "unwanted"], audience: "under18", ...g, source: S.takeItDown,
    title: { bn: "১৮ বছরের কম হলে", en: "If you are under 18" },
    claim: { bn: "টেক ইট ডাউন সেবায় ছবির একটি ডিজিটাল ফিঙ্গারপ্রিন্ট নিজের ফোনেই তৈরি করে জমা দেওয়া যায়, যাতে অংশীদার প্ল্যাটফর্মগুলো ছবিটি খুঁজে সরাতে পারে — ছবি নিজে কোথাও আপলোড হয় না। চাইল্ড হেল্পলাইন ১০৯৮-এ দিনরাত ২৪ ঘণ্টা ফোন করা যায়।", en: "With Take It Down you create a digital fingerprint of the image on your own phone and submit it, so partner platforms can find and remove it — the image itself is never uploaded. Child Helpline 1098 is open 24 hours." } },
  { id: "t-ncii", topicIds: ["ncii"], categoryId: "image", audience: "adult", ...g, source: S.stopncii,
    title: { bn: "অনুমতি ছাড়া ছবি ছড়ানো ঠেকানো", en: "Stopping intimate images from spreading" },
    claim: { bn: "প্রাপ্তবয়স্করা স্টপএনসিআইআই সেবায় নিজের ফোনেই ছবির ডিজিটাল ফিঙ্গারপ্রিন্ট (হ্যাশ) তৈরি করে জমা দিতে পারেন; অংশীদার প্ল্যাটফর্মগুলো মিলে যাওয়া ছবি সরাতে বা আটকাতে পারে। ছবি নিজে আপলোড হয় না।", en: "Adults can create a digital fingerprint (hash) of the image on their own phone with StopNCII; partner platforms can then remove or block matching images. The image itself is never uploaded." } },
  { id: "t-deepfake", topicIds: ["deepfake"], audience: "all", ...g, source: S.fbHelp,
    title: { bn: "এডিট করা বা ভুয়া ছবি-ভিডিও", en: "Edited or fake images and videos" },
    claim: { bn: "প্ল্যাটফর্মের রিপোর্ট অপশনে কনটেন্টটিকে ভুয়া বা অনুমতি ছাড়া শেয়ার করা অন্তরঙ্গ কনটেন্ট হিসেবে রিপোর্ট করুন। আগে পোস্টের লিংক ও স্ক্রিনশট রেখে দিন — সরানো হলে পরে প্রমাণ পাওয়া কঠিন।", en: "Use the platform's report option to flag it as fake or intimate content shared without consent. Save the post link and screenshots first — evidence is hard to find once removed." } },
  { id: "t-fake", topicIds: ["fake", "identity"], audience: "all", ...g, source: S.fbHelp,
    title: { bn: "ভুয়া প্রোফাইল রিপোর্ট করা", en: "Reporting a fake profile" },
    claim: { bn: "ফেসবুকসহ বেশিরভাগ প্ল্যাটফর্মে 'কেউ আমার ছদ্মবেশ ধরেছে' অপশনে ভুয়া প্রোফাইল রিপোর্ট করা যায়। প্রোফাইলের লিংক, ছবি আর পোস্টের স্ক্রিনশট রাখুন এবং পরিচিতদের সতর্ক করুন।", en: "Most platforms, including Facebook, let you report a fake profile as 'pretending to be me'. Keep the profile link, images and post screenshots, and warn people you know." } },
  { id: "t-hacked", topicIds: ["hacked"], categoryId: "privacy", audience: "all", ...g, source: S.fbHacked,
    title: { bn: "অ্যাকাউন্ট উদ্ধার", en: "Recovering an account" },
    claim: { bn: "ফেসবুক অ্যাকাউন্ট হ্যাক হলে ফেসবুকের হ্যাক হওয়া অ্যাকাউন্ট উদ্ধারের পাতা থেকে শুরু করুন। পাসওয়ার্ড বদলান, দুই ধাপের যাচাই চালু করুন এবং অচেনা ডিভাইস থেকে লগআউট করুন।", en: "If your Facebook account is hacked, start from Facebook's hacked-account recovery page. Change passwords, turn on two-factor authentication and log out of unknown devices." } },
  { id: "t-stalking", topicIds: ["stalking"], categoryId: "safety", audience: "all", ...g, source: S.pcsw,
    title: { bn: "নজরদারি বা পিছু নেওয়া", en: "Being watched or followed online" },
    claim: { bn: "প্রতিটি ঘটনার তারিখসহ নোট আর স্ক্রিনশট রাখুন, অ্যাকাউন্টে অচেনা লগইন আছে কিনা দেখুন। ভয় পেলে বা বিপদ মনে হলে দেরি না করে ৯৯৯-এ ফোন করুন।", en: "Note each incident with its date and keep screenshots; check accounts for unknown logins. If you feel in danger, call 999 without delay." } },
  { id: "t-threats", topicIds: ["threats", "coercion"], categoryId: "safety", audience: "all", ...g, source: S.pcsw,
    title: { bn: "হুমকির মেসেজ পেলে", en: "If you receive threats" },
    claim: { bn: "শারীরিক ক্ষতির হুমকি পেলে সঙ্গে সঙ্গে ৯৯৯-এ ফোন করুন। হুমকির মেসেজ মুছবেন না — স্ক্রিনশট আর লিংক রেখে পুলিশ সাইবার সাপোর্ট ফর উইমেন-এ জানাতে পারেন।", en: "If you're threatened with physical harm, call 999 straight away. Don't delete threatening messages — keep screenshots and links, and you can report to Police Cyber Support for Women." } },
  { id: "t-doxxing", topicIds: ["doxxing"], audience: "all", ...g, source: S.fbHelp,
    title: { bn: "ব্যক্তিগত তথ্য ছড়িয়ে পড়লে", en: "If your private details are published" },
    claim: { bn: "পোস্টটিকে প্ল্যাটফর্মে 'ব্যক্তিগত তথ্য প্রকাশ' হিসেবে রিপোর্ট করুন, লিংক ও স্ক্রিনশট রাখুন এবং প্রয়োজনে বাসা-কর্মস্থলের নিরাপত্তা নিয়ে কারো সাথে পরিকল্পনা করুন।", en: "Report the post to the platform as sharing private information, keep links and screenshots, and if needed plan your home and work safety with someone you trust." } },
  { id: "t-harassment", topicIds: ["harassment", "unwanted"], audience: "all", ...g, source: S.pcsw,
    title: { bn: "অনলাইন হয়রানির অভিযোগ", en: "Reporting online harassment" },
    claim: { bn: "পুলিশ সাইবার সাপোর্ট ফর উইমেন সাইবার হয়রানির শিকার নারীদের অভিযোগ নেয় — হটলাইন ০১৩২০-০০০৮৮৮, ইমেইল বা ফেসবুক পাতায়। জরুরি হলে ৯৯৯-এর মাধ্যমেও যোগাযোগ করা যায়।", en: "Police Cyber Support for Women takes complaints from women facing cyber harassment — hotline 01320-000888, email or Facebook page. In an emergency you can also reach them through 999." } },

  // ——— know-your-rights cards (also linked to categories) ———
  { id: "r-privacy", topicIds: ["identity", "doxxing"], rightId: "privacy", categoryId: "survivor", audience: "all", ...g, source: S.pcswNews,
    title: { bn: "আপনার পরিচয়ের গোপনীয়তা", en: "Keeping your identity confidential" },
    claim: { bn: "পুলিশ সাইবার সাপোর্ট ফর উইমেন জানিয়েছে, তাদের কাছে অভিযোগকারীর পরিচয় গোপন রাখা হয়। যেকোনো সেবায় সাহায্য চাওয়ার সময় আপনি পরিচয় গোপন রাখতে চান — তা স্পষ্ট করে বলতে পারেন।", en: "Police Cyber Support for Women says a complainant's identity is kept confidential. With any service, you can say clearly that you want your identity kept private." },
    appliesTo: { bn: "যিনি সাহায্য চাইছেন — নিজের জন্য বা প্রিয়জনের জন্য।", en: "Anyone seeking help — for themselves or a loved one." },
    steps: { bn: "অভিযোগের শুরুতেই গোপনীয়তার কথা বলুন; অনলাইনে নিজের ব্যক্তিগত তথ্য কম শেয়ার করুন।", en: "Mention confidentiality at the start; share less personal information online." } },
  { id: "r-assistance", topicIds: [], rightId: "assistance", categoryId: "reporting", audience: "all", ...g, source: S.pcsw,
    title: { bn: "কোথায় সাহায্য চাওয়া যায়", en: "Where you can seek help" },
    claim: { bn: "অনলাইন হয়রানির শিকার নারীরা পুলিশ সাইবার সাপোর্ট ফর উইমেন-এ হটলাইন, ইমেইল বা ফেসবুক পাতায় যোগাযোগ করতে পারেন; জরুরি অবস্থায় ৯৯৯।", en: "Women facing online harassment can contact Police Cyber Support for Women by hotline, email or Facebook page; in an emergency, 999." },
    appliesTo: { bn: "অনলাইন সহিংসতার শিকার নারী ও তাদের পরিবার।", en: "Women facing online abuse, and their families." },
    steps: { bn: "প্রমাণ গুছিয়ে নিন, তারপর আপনার সুবিধামতো মাধ্যমে যোগাযোগ করুন।", en: "Gather your evidence, then contact them through whichever channel suits you." } },
  { id: "r-evidence", topicIds: [], rightId: "evidence", categoryId: "reporting", audience: "all", ...g, source: S.pcsw,
    title: { bn: "প্রমাণ সংরক্ষণ", en: "Keeping evidence" },
    claim: { bn: "অভিযোগের সময় ঘটনার স্ক্রিনশট, লিংক, তারিখ ও সময় কাজে লাগে। মূল মেসেজ মুছবেন না; সম্ভব হলে আলাদা নিরাপদ জায়গায় কপি রাখুন।", en: "Screenshots, links, dates and times help when you complain. Don't delete original messages; if you can, keep a copy somewhere safe." },
    appliesTo: { bn: "যিনি পরে অভিযোগ বা রিপোর্ট করতে চাইতে পারেন।", en: "Anyone who may want to complain or report later." },
    steps: { bn: "পাশে থাকবো-র প্রমাণ সংরক্ষণ কিট ব্যবহার করে তালিকা ধরে কাজ করুন।", en: "Work through the list with Pashe Thakbo's evidence kit." } },
  { id: "r-legalaid", topicIds: [], rightId: "legalaid", categoryId: "reporting", audience: "all", ...g, source: S.nlasoNews,
    title: { bn: "বিনামূল্যে আইনি পরামর্শ", en: "Free legal advice" },
    claim: { bn: "সরকারি জাতীয় আইনগত সহায়তা প্রদান সংস্থার টোল-ফ্রি হেল্পলাইন এখন ১৬৬৯৯ (আগের ১৬৪৩০ নম্বরটি বদলানো হয়েছে)। এখানে ফোন করে বিনামূল্যে আইনি পরামর্শ নেওয়া যায়।", en: "The government National Legal Aid Services Organisation's toll-free helpline is now 16699 (it replaced 16430). You can call it for free legal advice." },
    appliesTo: { bn: "যে কেউ পরামর্শ চাইলে; আর্থিকভাবে অসচ্ছলদের জন্য জেলা লিগ্যাল এইড অফিসের সহায়তাও আছে।", en: "Anyone wanting advice; district legal aid offices also help people with limited means." },
    steps: { bn: "১৬৬৯৯-এ ফোন করুন; ঘটনার সংক্ষিপ্ত বিবরণ আর প্রমাণের তালিকা হাতের কাছে রাখুন।", en: "Call 16699; keep a short summary and your list of evidence to hand." } },
  { id: "r-child", topicIds: [], rightId: "child", categoryId: "child", audience: "under18", ...g, source: S.childLine,
    title: { bn: "শিশুদের জন্য সহায়তা", en: "Help for children" },
    claim: { bn: "চাইল্ড হেল্পলাইন ১০৯৮ দিনরাত ২৪ ঘণ্টা চালু থাকে; সমাজসেবা অধিদফতর ইউনিসেফের সহায়তায় এটি পরিচালনা করে।", en: "Child Helpline 1098 is open 24 hours; the Department of Social Services runs it with UNICEF support." },
    appliesTo: { bn: "১৮ বছরের কম বয়সী শিশু এবং তাদের পক্ষে যে কেউ।", en: "Children under 18, and anyone calling on their behalf." },
    steps: { bn: "১০৯৮-এ ফোন করুন; ছবি ছড়ানোর ভয় থাকলে টেক ইট ডাউন সেবাও দেখুন।", en: "Call 1098; if images may be shared, also look at Take It Down." } },
  { id: "r-complaint", topicIds: ["harassment"], rightId: "complaint", categoryId: "safety", audience: "all", ...g, source: S.pcsw,
    title: { bn: "অভিযোগ জানানোর মাধ্যম", en: "Ways to make a complaint" },
    claim: { bn: "পুলিশ সাইবার সাপোর্ট ফর উইমেন-এ হটলাইন ০১৩২০-০০০৮৮৮, ইমেইল বা ফেসবুক পাতায় অভিযোগ জানানো যায়। নিকটস্থ থানাতেও যাওয়া যায়।", en: "You can complain to Police Cyber Support for Women via hotline 01320-000888, email or Facebook page. You can also go to your local police station." },
    appliesTo: { bn: "অনলাইন সহিংসতার শিকার নারী।", en: "Women facing online abuse." },
    steps: { bn: "পাতার নিচের খসড়া টুল দিয়ে আগে নিজের কথা গুছিয়ে নিতে পারেন।", en: "You can organise your account first with the draft tool on this page." } },
  { id: "c-image", topicIds: [], categoryId: "image", audience: "all", ...g, source: S.stopncii,
    title: { bn: "কনটেন্ট সরানোর উপায়", en: "Content removal options" },
    claim: { bn: "প্রাপ্তবয়স্কদের জন্য স্টপএনসিআইআই আর ১৮ বছরের কমদের জন্য টেক ইট ডাউন — দুটোতেই ছবি আপলোড না করে ফোনে তৈরি ফিঙ্গারপ্রিন্ট দিয়ে অংশীদার প্ল্যাটফর্মে ছবি ঠেকানোর চেষ্টা করা হয়।", en: "StopNCII for adults and Take It Down for under-18s both use a fingerprint made on your phone — without uploading the image — to help partner platforms block it." } },
  { id: "c-privacy", topicIds: [], categoryId: "privacy", audience: "all", ...g, source: S.fbHelp,
    title: { bn: "অ্যাকাউন্টের নিরাপত্তা", en: "Account security" },
    claim: { bn: "প্রতিটি অ্যাকাউন্টে আলাদা শক্ত পাসওয়ার্ড ও দুই ধাপের যাচাই চালু রাখুন, আর প্রাইভেসি সেটিং থেকে কে আপনার তথ্য দেখতে পারে তা সীমিত করুন।", en: "Use a separate strong password and two-factor authentication on each account, and limit who can see your information in privacy settings." } },
];

const documents: LegalDocument[] = [
  { id: "cso2025", categoryId: "cyber", ...g, source: S.cyberOrd,
    name: { bn: "সাইবার সুরক্ষা অধ্যাদেশ, ২০২৫", en: "Cyber Security Ordinance 2025" }, docType: { bn: "অধ্যাদেশ", en: "Ordinance" },
    note: { bn: "২০২৩ সালের সাইবার নিরাপত্তা আইন বাতিল করে জারি করা হয়েছে। পরে সংসদে আইন হিসেবে পাসের এবং সংশোধনীর প্রস্তাবের খবর রয়েছে — সর্বশেষ অবস্থা যাচাই করুন।", en: "Issued while repealing the Cyber Security Act 2023. There are reports of it later being passed by Parliament and of proposed amendments — check the latest status." } },
  { id: "pornography2012", categoryId: "content", ...g, source: S.pornAct, name: { bn: "পর্নোগ্রাফি নিয়ন্ত্রণ আইন, ২০১২", en: "Pornography Control Act 2012" }, docType: { bn: "আইন", en: "Act" } },
  { id: "penal1860", categoryId: "general", ...g, source: S.bdlaws, name: { bn: "দণ্ডবিধি, ১৮৬০", en: "Penal Code 1860" }, docType: { bn: "আইন", en: "Act" } },
  { id: "women2000", categoryId: "women", ...g, source: S.bdlaws, name: { bn: "নারী ও শিশু নির্যাতন দমন আইন, ২০০০", en: "Prevention of Oppression Against Women and Children Act 2000" }, docType: { bn: "আইন", en: "Act" } },
  { id: "children2013", categoryId: "child", ...g, source: S.bdlaws, name: { bn: "শিশু আইন, ২০১৩", en: "Children Act 2013" }, docType: { bn: "আইন", en: "Act" } },
  { id: "evidence2022", categoryId: "procedure", ...g, source: S.evidenceAct, name: { bn: "সাক্ষ্য (সংশোধন) আইন, ২০২২", en: "Evidence (Amendment) Act 2022" }, docType: { bn: "আইন", en: "Act" }, note: { bn: "সাক্ষ্য আইন, ১৮৭২ সংশোধন করে ডিজিটাল প্রমাণ আদালতে গ্রহণযোগ্য করার বিধান যুক্ত করা হয়েছে।", en: "Amends the Evidence Act 1872 to make digital evidence admissible in court." } },
  { id: "pdpo2025", categoryId: "privacy", ...g, source: S.pdpo, name: { bn: "ব্যক্তিগত উপাত্ত সুরক্ষা অধ্যাদেশ, ২০২৫", en: "Personal Data Protection Ordinance 2025" }, docType: { bn: "অধ্যাদেশ", en: "Ordinance" }, note: { bn: "নভেম্বর ২০২৫-এ গেজেট প্রকাশিত; কিছু অংশ পরে কার্যকর হবে এবং ২০২৬-এ সংশোধনীর খবর রয়েছে — সর্বশেষ অবস্থা যাচাই করুন।", en: "Gazetted in November 2025; some parts take effect later and an amendment was reported in 2026 — check the latest status." } },
  { id: "domestic2010", categoryId: "women", ...g, source: S.bdlaws, name: { bn: "পারিবারিক সহিংসতা (প্রতিরোধ ও সুরক্ষা) আইন, ২০১০", en: "Domestic Violence (Prevention and Protection) Act 2010" }, docType: { bn: "আইন", en: "Act" } },
  { id: "ict2006", categoryId: "cyber", ...g, source: S.bdlaws, name: { bn: "তথ্য ও যোগাযোগ প্রযুক্তি আইন, ২০০৬", en: "Information and Communication Technology Act 2006" }, docType: { bn: "আইন", en: "Act" }, note: { bn: "এই আইনের কিছু ধারা পরে বাতিল হয়েছে — সর্বশেষ অবস্থা যাচাই করুন।", en: "Some sections of this Act were later repealed — check the latest status." } },
  { id: "telecom2001", categoryId: "cyber", ...g, source: S.bdlaws, name: { bn: "বাংলাদেশ টেলিযোগাযোগ আইন, ২০০১", en: "Bangladesh Telecommunication Act 2001" }, docType: { bn: "আইন", en: "Act" } },
  { id: "crpc1898", categoryId: "procedure", ...g, source: S.bdlaws, name: { bn: "ফৌজদারি কার্যবিধি, ১৮৯৮", en: "Code of Criminal Procedure 1898" }, docType: { bn: "আইন", en: "Act" } },
  { id: "trafficking2012", categoryId: "women", ...g, source: S.bdlaws, name: { bn: "মানব পাচার প্রতিরোধ ও দমন আইন, ২০১২", en: "Prevention and Suppression of Human Trafficking Act 2012" }, docType: { bn: "আইন", en: "Act" } },
  { id: "constitution", categoryId: "constitution", ...g, source: S.bdlaws, name: { bn: "গণপ্রজাতন্ত্রী বাংলাদেশের সংবিধান", en: "Constitution of the People's Republic of Bangladesh" }, docType: { bn: "সংবিধান", en: "Constitution" } },
  { id: "legalaid2000", categoryId: "legalaid", ...g, source: S.bdlaws, name: { bn: "আইনগত সহায়তা প্রদান আইন, ২০০০", en: "Legal Aid Services Act 2000" }, docType: { bn: "আইন", en: "Act" } },
];

const services: LegalService[] = [
  { id: "nlaso", ...g, source: S.nlasoNews, name: { bn: "জাতীয় আইনগত সহায়তা প্রদান সংস্থা", en: "National Legal Aid Services Organisation (NLASO)" },
    orgType: { bn: "সরকারি সংস্থা — আইন ও বিচার বিভাগের অধীন", en: "Government body — Law and Justice Division" },
    provides: { bn: "টোল-ফ্রি হেল্পলাইনে বিনামূল্যে আইনি পরামর্শ; জেলা লিগ্যাল এইড অফিসের মাধ্যমে আইনি সহায়তা।", en: "Free legal advice on a toll-free helpline; legal aid through district legal aid offices." },
    phone: "16699", website: "https://nlaso.gov.bd" },
  { id: "blast", ...g, source: S.blast, name: { bn: "বাংলাদেশ লিগ্যাল এইড অ্যান্ড সার্ভিসেস ট্রাস্ট (ব্লাস্ট)", en: "Bangladesh Legal Aid and Services Trust (BLAST)" },
    orgType: { bn: "বেসরকারি আইনি সহায়তা সংস্থা", en: "Non-governmental legal aid organisation" },
    provides: { bn: "আইনি পরামর্শ, মধ্যস্থতা ও মামলায় সহায়তা; সারা দেশে ইউনিট অফিস।", en: "Legal advice, mediation and help with cases; unit offices across the country." },
    phone: "+880 2 8391970", email: "mail@blast.org.bd", website: "https://www.blast.org.bd" },
  { id: "pcsw", ...g, source: S.pcsw, name: { bn: "পুলিশ সাইবার সাপোর্ট ফর উইমেন", en: "Police Cyber Support for Women (PCSW)" },
    orgType: { bn: "বাংলাদেশ পুলিশ সদর দফতরের নারী সাইবার সহায়তা সেবা", en: "All-women cyber support service of Police Headquarters" },
    provides: { bn: "অনলাইন হয়রানির শিকার নারীদের অভিযোগ গ্রহণ ও সহায়তা; অভিযোগকারীর পরিচয় গোপন রাখা হয়।", en: "Takes complaints from and helps women facing online harassment; the complainant's identity is kept confidential." },
    phone: "01320-000888", email: "cybersupport.women@police.gov.bd", website: "https://www.facebook.com/PCSW.PHQ" },
  { id: "childprot", ...g, source: S.childLine, name: { bn: "চাইল্ড হেল্পলাইন ১০৯৮", en: "Child Helpline 1098" },
    orgType: { bn: "সমাজসেবা অধিদফতর (ইউনিসেফের সহায়তায়)", en: "Department of Social Services (with UNICEF support)" },
    provides: { bn: "শিশু সুরক্ষা ও সহায়তা — যে কেউ শিশুর পক্ষে ফোন করতে পারেন।", en: "Child protection and support — anyone can call on a child's behalf." },
    phone: "1098", hours: { bn: "দিনরাত ২৪ ঘণ্টা", en: "24 hours" } },
  { id: "helpline109", ...g, source: S.dailyStar109, name: { bn: "জাতীয় হেল্পলাইন ১০৯", en: "National Helpline 109" },
    orgType: { bn: "মহিলা ও শিশু বিষয়ক মন্ত্রণালয়", en: "Ministry of Women and Children Affairs" },
    provides: { bn: "উদ্ধার, আইনি ও মানসিক সহায়তা, স্বাস্থ্যসেবায় রেফারেল এবং সাইবার সহিংসতা বিষয়ে পরামর্শ।", en: "Rescue, legal and psychosocial support, health referrals and guidance on cyber violence." },
    phone: "109", hours: { bn: "দিনরাত ২৪ ঘণ্টা · টোল-ফ্রি", en: "24 hours · toll-free" } },
  { id: "ask", ...g, source: S.askLegalAid, name: { bn: "আইন ও সালিশ কেন্দ্র", en: "Ain o Salish Kendra (ASK)" },
    orgType: { bn: "বেসরকারি মানবাধিকার ও আইনি সহায়তা সংস্থা", en: "Non-governmental human rights and legal aid organisation" },
    provides: { bn: "আইনি সহায়তা, মধ্যস্থতা, মামলায় সহায়তা ও মনো-সামাজিক কাউন্সেলিং।", en: "Legal aid, mediation, help with litigation and psychosocial counselling." },
    phone: "01724-415677", email: "ask@citechco.net", website: "https://www.askbd.org", hours: { bn: "সকাল ৯টা – বিকেল ৫টা", en: "9am – 5pm" } },
];

const faq: FaqAnswer[] = [
  { id: "faq-1", ...g, source: S.nlasoNews, answer: { bn: "হ্যাঁ। সরকারি জাতীয় আইনগত সহায়তা প্রদান সংস্থার টোল-ফ্রি হেল্পলাইন ১৬৬৯৯-এ ফোন করে বিনামূল্যে আইনি পরামর্শ নেওয়া যায়। আর্থিকভাবে অসচ্ছলদের জন্য জেলা লিগ্যাল এইড অফিসও সহায়তা দেয়।", en: "Yes. You can call the government NLASO toll-free helpline 16699 for free legal advice. District legal aid offices also help people with limited means." } },
  { id: "faq-2", ...g, source: S.nlasoNews, answer: { bn: "হ্যাঁ, পরামর্শ নিতে প্রমাণ লাগে না। তবে যা আছে — স্ক্রিনশট, লিংক, তারিখ — তা রেখে দিন; পরে কাজে লাগতে পারে।", en: "Yes, you don't need evidence to get advice. But keep whatever you have — screenshots, links, dates — it may help later." } },
  { id: "faq-3", ...g, source: S.blast, answer: { bn: "হ্যাঁ। অভিযোগের আগে ১৬৬৯৯ হেল্পলাইনে বা ব্লাস্টের মতো আইনি সহায়তা সংস্থায় পরামর্শ নিয়ে তারপর সিদ্ধান্ত নিতে পারেন।", en: "Yes. You can get advice from the 16699 helpline or a legal aid organisation such as BLAST before deciding." } },
  { id: "faq-4", ...g, source: S.pcsw, answer: { bn: "পুলিশ সাইবার সাপোর্ট ফর উইমেন-এ হটলাইন ০১৩২০-০০০৮৮৮, ইমেইল বা ফেসবুক পাতায় অভিযোগ জানানো যায়; জরুরি হলে ৯৯৯। নিকটস্থ থানাতেও যাওয়া যায়।", en: "You can complain to Police Cyber Support for Women via hotline 01320-000888, email or Facebook page; in an emergency, 999. You can also go to your local police station." } },
  { id: "faq-5", ...g, source: S.fbHelp, answer: { bn: "পোস্টটি প্ল্যাটফর্মে রিপোর্ট করুন, লিংক ও স্ক্রিনশট রাখুন, আর প্রয়োজনে নিজের নিরাপত্তার পরিকল্পনা করুন। নারীরা পুলিশ সাইবার সাপোর্ট ফর উইমেন-এ জানাতে পারেন।", en: "Report the post to the platform, keep links and screenshots, and plan for your safety if needed. Women can also tell Police Cyber Support for Women." } },
  { id: "faq-6", ...g, source: S.fbHacked, answer: { bn: "প্ল্যাটফর্মের অ্যাকাউন্ট উদ্ধারের পাতা থেকে শুরু করুন (ফেসবুকের জন্য হ্যাক হওয়া অ্যাকাউন্টের পাতা), পাসওয়ার্ড বদলান আর দুই ধাপের যাচাই চালু করুন। পরিচিতদের জানিয়ে দিন যেন সন্দেহজনক মেসেজে সাড়া না দেয়।", en: "Start from the platform's recovery page (for Facebook, the hacked-account page), change passwords and turn on two-factor authentication. Warn contacts not to respond to suspicious messages." } },
  { id: "faq-7", status: "under_review", answer: { bn: "", en: "" } },
  { id: "faq-8", ...g, source: S.nlasoNews, answer: { bn: "এখনই অভিযোগ না করলেও চলবে — সিদ্ধান্ত আপনার। এর মধ্যে প্রমাণ সংরক্ষণ করে রাখুন এবং চাইলে ১৬৬৯৯-এ বিনামূল্যে পরামর্শ নিন।", en: "You don't have to complain now — it's your decision. Meanwhile keep your evidence safe and, if you like, get free advice on 16699." } },
  { id: "faq-9", ...g, source: S.stopncii, answer: { bn: "প্ল্যাটফর্মে রিপোর্ট আর স্টপএনসিআইআই সেবা দেশের বাইরে থেকেও ব্যবহার করা যায়। পুলিশ সাইবার সাপোর্ট ফর উইমেন-এ ইমেইলেও যোগাযোগ করা যায়।", en: "Platform reports and StopNCII work from outside the country too. You can also email Police Cyber Support for Women." } },
  { id: "faq-10", ...g, source: S.pcswNews, answer: { bn: "সাহায্য চাওয়ার সময় স্পষ্ট বলুন যে পরিচয় গোপন রাখতে চান। পুলিশ সাইবার সাপোর্ট ফর উইমেন জানিয়েছে, অভিযোগকারীর পরিচয় গোপন রাখা হয়। অনলাইনে নিজের ব্যক্তিগত তথ্য কম শেয়ার করুন।", en: "When asking for help, say clearly that you want your identity kept private. Police Cyber Support for Women says complainants' identities are kept confidential. Share less personal information online." } },
];

export const seedLibrary: LegalLibrary = { entries, documents, services, faq, origin: "seed" };
