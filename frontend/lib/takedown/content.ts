/**
 * Takedown page text (Bangla + English). Team-written guidance only: no URLs, phone numbers,
 * platform steps, legal processes or timelines live here — those come from the verified library
 * (lib/resources) and are rendered with their source and checked date.
 */
import type { Bi } from "@/lib/legal/types";
import type { AgeGroup, HarmType } from "./rules";
import type { Stage } from "./tracker";

const b = (bn: string, en: string): Bi => ({ bn, en });

export const hero = {
  eyebrow: b("ক্ষতিকর কনটেন্ট সরানো", "Removing harmful content"),
  title: b("ক্ষতিকর কনটেন্ট সরানোর গাইড", "Guide to removing harmful content"),
  lead: b(
    "আপনার ছবি, ভিডিও বা তথ্য অনলাইনে ছড়িয়ে পড়লে কোথা থেকে শুরু করবেন — ধাপে ধাপে, নিজের গতিতে। ছবিটা আপনাকে আর দেখতে হবে না।",
    "If your photo, video or details are spreading online, here is where to start — step by step, at your own pace. You won't have to look at it again.",
  ),
  start: b("আমার পরিকল্পনা তৈরি করুন", "Build my plan"),
  how: b("কীভাবে কাজ করে", "How it works"),
  chips: [
    b("কিছুই সংরক্ষণ হয় না", "Nothing is saved"),
    b("ছবি আপলোড করতে হয় না", "No image upload"),
    b("লগইন লাগে না", "No login"),
  ],
  polaroids: [b("ধাপে ধাপে এগোই", "One step at a time"), b("আপনি একা নন", "You're not alone")],
};

export const reassure = [
  { title: b("এটা আপনার দোষ নয়", "This is not your fault"), body: b("যে ছড়িয়েছে, দায় তার।", "The responsibility lies with whoever shared it.") },
  { title: b("আবার দেখতে হবে না", "You won't have to see it again"), body: b("এই পাতায় কোনো ছবি, প্রিভিউ বা লিংকের ঝলক দেখানো হয় না।", "This page never shows images, previews or link snippets.") },
  { title: b("নিজের গতিতে", "At your own pace"), body: b("যেকোনো সময় থামুন — কিছুই হারাবে না, কিছুই জমা থাকে না।", "Stop any time — nothing is lost, nothing is kept.") },
];

export const evidenceNudge = {
  title: b("রিপোর্ট করার আগে প্রমাণ রাখুন", "Keep evidence before you report"),
  body: b(
    "কনটেন্ট সরে গেলে প্রমাণও হারিয়ে যেতে পারে। আগে লিংক, অ্যাকাউন্টের নাম আর তারিখ লিখে রাখুন — তারপর রিপোর্ট করুন।",
    "Once content is removed, the evidence can go too. Note the link, the account name and the date first — then report.",
  ),
  cta: b("প্রমাণ সংরক্ষণ কিট খুলুন", "Open the Evidence Kit"),
  minor: b(
    "১৮ বছরের কম হলে: ছবিটি ডাউনলোড বা স্ক্রিনশট করবেন না। শুধু লিংক আর অ্যাকাউন্টের নাম লিখে রাখুন।",
    "If you are under 18: don't download or screenshot the image. Only note the links and account names.",
  ),
};

/* ---------------------------------------------------------------- planner */

export const planner = {
  eyebrow: b("আপনার পরিকল্পনা", "Your plan"),
  title: b("তিনটি প্রশ্ন, তারপর আপনার নিজের তালিকা", "Three questions, then your own list"),
  sub: b("উত্তর এই ডিভাইসের মেমরিতেই থাকে — পাতা বন্ধ করলে মুছে যায়।", "Answers stay in this device's memory — closing the page clears them."),
  qType: b("কী ধরনের কনটেন্ট?", "What kind of content?"),
  qPlaces: b("কোথায় দেখা যাচ্ছে? (একাধিক বেছে নিতে পারেন)", "Where does it appear? (choose any)"),
  qAge: b("কনটেন্টে যিনি আছেন, তাঁর বয়স (বা ছবি তোলার সময়ের বয়স)", "Age of the person in it (or their age when it was taken)"),
  empty: b("ওপরের প্রশ্নগুলোর উত্তর দিলে এখানে আপনার ধাপগুলো দেখা যাবে।", "Answer the questions above and your steps will appear here."),
  planTitle: b("আপনার ধাপগুলো", "Your steps"),
  done: b("সম্পন্ন", "done"),
  save: b("তালিকা সংরক্ষণ (ফাইল)", "Save list (file)"),
  share: b("শেয়ার / কপি", "Share / copy"),
  copied: b("কপি হয়েছে", "Copied"),
  reset: b("নতুন করে শুরু", "Start over"),
  openGuide: b("ধাপগুলো দেখুন", "See the steps"),
  minorNote: b(
    "১৮-র কম বা বয়স নিশ্চিত না হলে আমরা সবসময় শিশুদের জন্য তৈরি পথ দেখাই। ছবি ডাউনলোড বা স্ক্রিনশট করবেন না।",
    "Under 18, or not sure? We always show the route made for children. Don't download or screenshot the image.",
  ),
};

export const typeLabels: Record<HarmType, Bi> = {
  intimate: b("অন্তরঙ্গ ছবি বা ভিডিও", "Intimate photo or video"),
  deepfake: b("বিকৃত / ভুয়া (এডিট করা) ছবি", "Edited / fake (deepfake) image"),
  fake: b("আমার নামে ভুয়া প্রোফাইল", "Fake profile in my name"),
  threat: b("হুমকি বা ব্ল্যাকমেইল", "Threats or blackmail"),
  doxx: b("ব্যক্তিগত তথ্য ফাঁস", "Personal details leaked"),
  hacked: b("অ্যাকাউন্ট হ্যাক হয়েছে", "Account hacked"),
};

export const ageLabels: Record<AgeGroup, Bi> = {
  adult: b("১৮ বা তার বেশি", "18 or over"),
  minor: b("১৮-র কম", "Under 18"),
  unknown: b("নিশ্চিত নই", "Not sure"),
};

export const placeLabels: Record<"google" | "website", Bi> = {
  google: b("গুগল সার্চ ফলাফল", "Google search results"),
  website: b("অন্য কোনো ওয়েবসাইট", "Another website"),
};

export const stepText = {
  evidence: {
    title: b("আগে প্রমাণ রাখুন", "Keep evidence first"),
    standard: b(
      "লিংক, অ্যাকাউন্টের নাম আর তারিখ লিখে রাখুন। স্ক্রিনশট নিতে কষ্ট হলে বিশ্বস্ত কাউকে পাশে রাখুন।",
      "Note the link, account name and date. If taking screenshots feels hard, have someone you trust with you.",
    ),
    linksOnly: b(
      "শুধু লিংক আর অ্যাকাউন্টের নাম লিখে রাখুন। ছবিটি ডাউনলোড বা স্ক্রিনশট করবেন না।",
      "Only note the links and account names. Don't download or screenshot the image.",
    ),
    cta: b("প্রমাণ সংরক্ষণ কিট", "Evidence Kit"),
  },
  manipulated: {
    title: b("জানান যে এটি বিকৃত বা বানানো", "Say that it is edited or made up"),
    body: b("রিপোর্টে লিখুন যে ছবিটি আপনার সম্মতি ছাড়া তৈরি বা বিকৃত করা। নিচে একটি তৈরি বার্তা আছে।", "In your report, say it was made or edited without your consent. A ready message is below."),
    cta: b("তৈরি বার্তা দেখুন", "See the ready message"),
  },
  pending: {
    google: b("গুগল সার্চ থেকে সরানোর অনুরোধ", "Asking Google to remove search results"),
    website: b("অন্য ওয়েবসাইটে রিপোর্ট", "Reporting on another website"),
    appeal: b("সিদ্ধান্তের বিরুদ্ধে আবেদন", "Appealing a decision"),
    body: b("যে ওয়েবসাইটে কনটেন্টটি আছে, আগে সেখানে রিপোর্ট করুন — পাতার মেনু, ‘রিপোর্ট’ বা ‘যোগাযোগ’ অংশ খুঁজুন। লিংকটি নিচের হিসাবের অংশে লিখে রাখুন।", "Report it first on the website where it appears — look for the page menu, ‘Report’ or ‘Contact’. Note the link in the tracker below."),
    googleBody: b("সার্চ ফলাফলের লিংকটি খুলে যে ওয়েবসাইটে কনটেন্টটি আছে, সেখানে রিপোর্ট করুন। ছবি দেখার দরকার নেই — লিংক আর পাতার নাম লিখে রাখলেই চলবে।", "Open the result's link and report the content on the website where it sits. You don't need to view the image — noting the link and page name is enough."),
  },
  notRemoved: {
    title: b("সরানো না হলে কী করবেন", "If it isn't removed"),
    body: b("সাড়া না পেলে বা কনটেন্ট থেকে গেলে পরের পথগুলো দেখুন।", "If there is no reply or it stays up, see the next routes."),
    cta: b("পরের পথ দেখুন", "See next routes"),
  },
  platformPending: b("এই প্ল্যাটফর্মের রিপোর্ট নির্দেশনা যাচাই চলছে।", "Reporting guidance for this platform is being checked."),
};

/* ---------------------------------------------------------------- how removal works */

export const how = {
  eyebrow: b("সহজ ভাষায়", "In plain words"),
  title: b("ডিজিটাল ছাপ দিয়ে সরানো কীভাবে কাজ করে", "How removal with a digital fingerprint works"),
  sub: b("নিজে চালান — আপনা থেকে কিছু চলবে না।", "You control it — nothing plays by itself."),
  play: b("চালান", "Play"),
  next: b("পরের ধাপ", "Next"),
  back: b("আগের ধাপ", "Back"),
  again: b("আবার দেখুন", "Watch again"),
  scenes: [
    { title: b("ছবি আপনার ফোনেই থাকে", "The image stays on your phone"), body: b("সেবার পাতায় ছবি বেছে নিলে আপনার ডিভাইসেই একটি ডিজিটাল ছাপ (হ্যাশ) তৈরি হয়।", "When you select the image on the service's page, a digital fingerprint (hash) is made on your own device.") },
    { title: b("শুধু ছাপটি যায়", "Only the fingerprint travels"), body: b("ছাপটি কিছু অক্ষর-সংখ্যার কোড — এটা থেকে ছবি দেখা যায় না।", "The fingerprint is a code of letters and numbers — the image can't be seen from it.") },
    { title: b("অংশীদার প্ল্যাটফর্ম মিলিয়ে দেখে", "Partner platforms compare"), body: b("অংশগ্রহণকারী প্ল্যাটফর্মগুলো নিজেদের কনটেন্টের সাথে ছাপটি মিলিয়ে দেখে।", "Participating platforms compare the fingerprint with content on their service.") },
    { title: b("মিল পেলে ব্যবস্থা নিতে পারে", "A match can lead to action"), body: b("মিল পেলে প্ল্যাটফর্ম ব্যবস্থা নিতে পারে — তবে সব জায়গা থেকে সরানোর নিশ্চয়তা নেই।", "If there is a match the platform can act — but removal everywhere is not guaranteed.") },
  ],
  partners: b("কোন কোন প্ল্যাটফর্ম অংশ নেয়", "Which platforms take part"),
  sourceNote: b("এই ব্যাখ্যা সেবাগুলোর যাচাই করা বিবরণ থেকে:", "This explanation comes from the services' checked descriptions:"),
};

/* ---------------------------------------------------------------- platform guides */

export const platformUi = {
  eyebrow: b("প্ল্যাটফর্ম অনুযায়ী", "By platform"),
  title: b("কোন প্ল্যাটফর্মে কীভাবে রিপোর্ট করবেন", "How to report on each platform"),
  sub: b("একটি প্ল্যাটফর্ম বেছে নিন — ধাপগুলো উৎস ও যাচাইয়ের তারিখসহ।", "Pick a platform — steps with their source and checked date."),
  open: b("ধাপ দেখুন", "See steps"),
  practice: b("এক এক করে দেখান", "Show one at a time"),
  all: b("সব ধাপ একসাথে", "All steps together"),
  step: b("ধাপ", "Step"),
  of: b("এর মধ্যে", "of"),
  next: b("পরের ধাপ", "Next step"),
  back: b("আগের ধাপ", "Previous"),
  appeal: b("রিপোর্ট বাতিল হলে আবেদন", "If your report is rejected"),
  pending: b("যাচাই চলছে", "Being checked"),
};

/* ---------------------------------------------------------------- harm tabs */

export type TabId = "intimate" | "deepfake" | "fake" | "doxx" | "hacked" | "google";
export const tabs: { id: TabId; label: Bi; intro: Bi; resources: string[]; template?: "deepfake" | "warn"; pending?: boolean }[] = [
  {
    id: "intimate",
    label: b("অন্তরঙ্গ ছবি", "Intimate images"),
    intro: b("বয়স অনুযায়ী সঠিক সেবা বেছে নিন। দুটোতেই ছবি কোথাও পাঠাতে হয় না।", "Pick the right service for the age. Neither needs the image to be sent anywhere."),
    resources: ["guide-removal", "stopncii", "takeitdown"],
  },
  {
    id: "deepfake",
    label: b("বিকৃত ছবি", "Deepfakes"),
    intro: b("ছবিটি বানানো হলেও এটি আপনার ক্ষতি করছে — রিপোর্ট করার অধিকার আপনার আছে।", "Even if the image is fabricated, it is harming you — you can report it."),
    resources: ["guide-removal"],
    template: "deepfake",
  },
  {
    id: "fake",
    label: b("ভুয়া প্রোফাইল", "Fake profile"),
    intro: b("প্রোফাইল রিপোর্ট করুন, আর পরিচিতদের আগেই সতর্ক করে দিন।", "Report the profile, and warn your contacts early."),
    resources: ["guide-fake"],
    template: "warn",
  },
  {
    id: "doxx",
    label: b("ব্যক্তিগত তথ্য ফাঁস", "Personal info leak"),
    intro: b("ফোন নম্বর বা ঠিকানা ছড়ালে আগে নিজের নিরাপত্তা, তারপর গোপনীয়তা সেটিংস।", "If your number or address is out, safety first, then privacy settings."),
    resources: ["guide-privacy", "pcsw"],
  },
  {
    id: "hacked",
    label: b("হ্যাক হওয়া অ্যাকাউন্ট", "Hacked account"),
    intro: b("আগে অ্যাকাউন্ট ফিরিয়ে নিন, তারপর দুই ধাপের যাচাই চালু করুন।", "Get the account back first, then turn on two-step verification."),
    resources: ["guide-recovery", "guide-2sv"],
  },
  {
    id: "google",
    label: b("গুগল সার্চ", "Google search"),
    intro: b("মূল পাতা থেকে সরলেও সার্চে কিছুদিন দেখা যেতে পারে।", "Even after removal from the page, it may show in search for a while."),
    resources: [],
    pending: true,
  },
];

export const templates = {
  deepfake: {
    title: b("প্ল্যাটফর্মকে পাঠানোর বার্তা", "Message to send the platform"),
    text: b(
      "এই ছবি/ভিডিওটি আমার সম্মতি ছাড়া তৈরি বা বিকৃত করা হয়েছে, এবং এতে আমাকে চেনা যায়। এটি আমার ক্ষতি করছে। অনুগ্রহ করে কনটেন্টটি সরিয়ে দিন। লিংক: [এখানে লিংক]",
      "This image/video was made or edited without my consent, and I can be identified in it. It is harming me. Please remove it. Link: [link here]",
    ),
  },
  warn: {
    title: b("পরিচিতদের সতর্ক করার বার্তা", "Message to warn your contacts"),
    text: b(
      "আমার নামে কেউ একটি ভুয়া অ্যাকাউন্ট খুলেছে। ওই অ্যাকাউন্ট থেকে মেসেজ এলে সাড়া দেবেন না, টাকা বা ছবি পাঠাবেন না। পারলে অ্যাকাউন্টটি রিপোর্ট করে দিন। ধন্যবাদ।",
      "Someone has opened a fake account in my name. If it messages you, please don't reply or send money or photos. If you can, report the account. Thank you.",
    ),
  },
  edit: b("নিজের মতো বদলে নিন — লেখা এই ডিভাইসেই থাকে।", "Edit it as you like — the text stays on this device."),
  copy: b("কপি করুন", "Copy"),
  copied: b("কপি হয়েছে", "Copied"),
};

/* ---------------------------------------------------------------- tracker */

export const trackerUi = {
  eyebrow: b("নিজের হিসাব", "Your own record"),
  title: b("রিপোর্টের হিসাব রাখুন", "Keep track of your reports"),
  sub: b("সব কিছু এই ট্যাবের মেমরিতে — কোথাও পাঠানো বা সংরক্ষণ হয় না। চাইলে ফাইল হিসেবে নিজের ডিভাইসে রাখুন।", "Everything stays in this tab's memory — nothing is sent or saved. Save it as a file on your own device if you like."),
  stages: { found: b("খুঁজে পাওয়া", "Found"), reported: b("রিপোর্ট করা", "Reported"), removed: b("সরানো হয়েছে", "Removed") } satisfies Record<Stage, Bi>,
  place: b("কোথায়", "Where"),
  placeHint: b("যেমন: ফেসবুক পোস্ট", "e.g. Facebook post"),
  link: b("লিংক (ঐচ্ছিক)", "Link (optional)"),
  linkHint: b("লিংক পেস্ট করুন — শুধু এখানেই থাকে", "Paste a link — it stays here only"),
  note: b("নোট (ঐচ্ছিক)", "Note (optional)"),
  add: b("যোগ করুন", "Add"),
  empty: b("এখনো কিছু নেই", "Nothing yet"),
  toReported: b("রিপোর্ট করেছি", "I reported it"),
  toRemoved: b("সরানো হয়েছে", "It's removed"),
  back: b("আগের ধাপে", "Move back"),
  remove: b("মুছুন", "Delete"),
  noReply: b("৭ দিনে সাড়া পাইনি", "No reply in 7 days"),
  noReplyCta: b("পরের পথ", "Next routes"),
  csv: b("স্প্রেডশিট ফাইল", "Spreadsheet file"),
  txt: b("লেখা ফাইল", "Text file"),
  draft: b("অভিযোগের খসড়ায় যোগ করুন", "Add to complaint draft"),
  draftDone: b("কপি হয়েছে — অভিযোগের খসড়ায় পেস্ট করুন", "Copied — paste it into the complaint draft"),
  openDraft: b("খসড়া খুলুন", "Open the draft"),
  clear: b("সব মুছুন", "Clear all"),
  exportTitle: b("রিপোর্টের হিসাব", "Report notes"),
  reportedOn: b("রিপোর্ট", "Reported"),
  removedOn: b("সরানো", "Removed"),
  noJs: b("হিসাব রাখার এই অংশটি চালাতে ব্রাউজারে জাভাস্ক্রিপ্ট চালু থাকা দরকার। বাকি পাতা ছাড়াই কাজ করে।", "This tracker needs JavaScript. The rest of the page works without it."),
  celebrate: b("সরানো হয়েছে — আপনি পেরেছেন।", "Removed — you did it."),
};

/* ---------------------------------------------------------------- bottom sections */

export const myths: { myth: Bi; fact: Bi; from: "library" | "team"; ref?: string }[] = [
  {
    myth: b("সরাতে হলে ছবিটা কাউকে পাঠাতে হবে।", "To remove it, I have to send the image to someone."),
    fact: b("ডিজিটাল ছাপ সেবাগুলোতে ছবি পাঠাতে হয় না — ছাপটি আপনার ডিভাইসেই তৈরি হয়।", "Fingerprint services don't need the image — the fingerprint is made on your device."),
    from: "library",
    ref: "stopncii",
  },
  {
    myth: b("রিপোর্ট করলেই সঙ্গে সঙ্গে সরে যাবে।", "Reporting means it is removed straight away."),
    fact: b("রিপোর্ট করলেই সরানো হবে — এমন নিশ্চয়তা নেই; তবু চেষ্টা করা অর্থবহ।", "Reporting does not guarantee removal — it is still worth doing."),
    from: "library",
    ref: "guide-removal",
  },
  {
    myth: b("১৮-র কম হলে কিছু করার নেই।", "If I'm under 18, nothing can be done."),
    fact: b("১৮ বছরের কম বয়সে তোলা ছবির জন্য আলাদা সেবা আছে, আর শিশু হেল্পলাইনও।", "There is a service for images taken under 18, and a child helpline too."),
    from: "library",
    ref: "takeitdown",
  },
  {
    myth: b("এটা ঘটেছে, তাই দোষ আমার।", "It happened, so it's my fault."),
    fact: b("না। যে আপনার সম্মতি ছাড়া ছড়িয়েছে, দায় তার।", "No. The person who shared it without your consent is responsible."),
    from: "team",
  },
];

export const mythUi = {
  eyebrow: b("ভুল ধারণা ও সত্য", "Myths and facts"),
  title: b("যা শুনেছেন, আর যা আসলে সত্য", "What you may have heard, and what is true"),
  myth: b("ভুল ধারণা", "Myth"),
  fact: b("সত্য", "Fact"),
  team: b("পাশে থাকবো দলের কথা", "From the Pashe Thakbo team"),
};

export const notRemoved = {
  title: b("সরানো না হলে", "If it isn't removed"),
  body: b(
    "অনেক সময় প্রথম রিপোর্টে কাজ হয় না — এটা আপনার ব্যর্থতা নয়। আবার রিপোর্ট করতে পারেন, অন্য কারণ বেছে নিতে পারেন, আর আইনি বা পুলিশি সহায়তা নিতে পারেন।",
    "Often the first report doesn't work — that is not your failure. You can report again, choose a different reason, and get legal or police support.",
  ),
  points: [
    b("আপনার হিসাব ও প্রমাণ সাথে রাখুন।", "Keep your notes and evidence with you."),
    b("একই কনটেন্ট আবার রিপোর্ট করুন, সম্ভব হলে অন্য কারণ বেছে নিন।", "Report the same content again, choosing another reason if you can."),
    b("নিচের সেবাগুলো বিনামূল্যে পরামর্শ বা অভিযোগে সাহায্য করে।", "The services below help with free advice or complaints."),
  ],
};

export const helping = {
  title: b("অন্য কাউকে সাহায্য করছেন?", "Helping someone else?"),
  body: b(
    "তাঁর অনুমতি নিয়ে এগোন, সিদ্ধান্ত তাঁকেই নিতে দিন। কনটেন্টটি নিজে খুলে দেখবেন না বা অন্যদের দেখাবেন না।",
    "Go ahead with their permission and let them decide. Don't open the content yourself or show it to others.",
  ),
  cta: b("পরিবারের জন্য গাইড", "Guide for families"),
  tips: [
    b("আগে মন দিয়ে শুনুন, প্রশ্ন পরে", "Listen first, questions later"),
    b("বলুন: “এটা তোমার দোষ নয়”", "Say: “This is not your fault”"),
    b("তার অনুমতি ছাড়া কাউকে জানাবেন না", "Don't tell anyone without their permission"),
  ],
};

export const care = {
  title: b("নিজের যত্ন নিন", "Take care of yourself"),
  body: b("এই কাজটা ক্লান্তিকর। মাঝে মাঝে থামুন, পানি খান, কারও সাথে কথা বলুন।", "This is exhausting. Pause now and then, drink water, talk to someone."),
  polaroid: b("একটু বিরতি নিন", "Take a short break"),
  emergency: b("এখনই বিপদে? জরুরি নম্বর দেখুন", "In danger now? See emergency numbers"),
};

export const faqUi = { eyebrow: b("প্রশ্নোত্তর", "Questions"), title: b("সাধারণ প্রশ্ন", "Common questions") };
export const faqs: { q: Bi; a: Bi; ref?: string }[] = [
  {
    q: b("ছবিটা কি আমাকে আবার দেখতে হবে?", "Will I have to look at the image again?"),
    a: b("এই পাতায় কোনো ছবি বা প্রিভিউ দেখানো হয় না। ডিজিটাল ছাপ সেবায় ছবি আপনার ডিভাইসেই থাকে।", "This page never shows images or previews. With fingerprint services, the image stays on your device."),
    ref: "stopncii",
  },
  {
    q: b("সরাতে কত দিন লাগবে?", "How long will removal take?"),
    a: b("যাচাই করা কোনো সময়সীমা আমাদের তালিকায় নেই, তাই আমরা কোনো সময় বলছি না। তবে রিপোর্টের পর ৭ দিনে সাড়া না পেলে হিসাবের অংশটি আপনাকে মনে করিয়ে দেবে।", "We have no checked timeline, so we don't give one. If you get no reply 7 days after reporting, the tracker will flag it."),
  },
  {
    q: b("আমার হিসাব বা লিংক কি কোথাও জমা থাকে?", "Are my notes or links stored anywhere?"),
    a: b("না। সবকিছু এই ট্যাবের মেমরিতে থাকে; ট্যাব বন্ধ করলে মুছে যায়। ফাইল নিতে চাইলে তা শুধু আপনার ডিভাইসে নামে।", "No. Everything stays in this tab's memory and is cleared when you close it. Files you save only go to your own device."),
  },
  {
    q: b("১৮ বছরের কম হলে কী করব?", "What if I'm under 18?"),
    a: b("আপনার জন্য আলাদা সেবা আছে। ছবি ডাউনলোড বা স্ক্রিনশট করবেন না — শুধু লিংক রাখুন, আর বিশ্বস্ত বড় কাউকে পাশে রাখুন।", "There is a service for you. Don't download or screenshot the image — just keep the links, and have a trusted adult with you."),
    ref: "takeitdown",
  },
];

export const nextUi = {
  eyebrow: b("এরপর", "Next"),
  title: b("এরপর কোথায় যাবেন", "Where to go next"),
  cards: [
    { key: "evidence", title: b("প্রমাণ গুছিয়ে নিন", "Organise your evidence"), body: b("লিংক, স্ক্রিনশট আর তারিখ এক জায়গায় — ফাইল থাকে আপনার ডিভাইসেই।", "Links, screenshots and dates in one place — files stay on your device."), cta: b("প্রমাণ সংরক্ষণ কিট", "Evidence Kit") },
    { key: "assistant", title: b("বন্ধুর সাথে কথা বলুন", "Talk with Bondhu"), body: b("কী করবেন বুঝতে না পারলে ধাপে ধাপে ভেবে নিন — কোনো লগইন লাগে না।", "Not sure what to do? Think it through step by step — no login."), cta: b("কথা শুরু করুন", "Start talking") },
    { key: "legal", title: b("আপনার অধিকার জানুন", "Know your rights"), body: b("আইনি সহায়তা আর অভিযোগের খসড়া — আপনার হিসাব সেখানে কাজে লাগবে।", "Legal aid and a complaint draft — your notes will help there."), cta: b("আইন ও অধিকার", "Law & rights") },
  ],
};

export const toc = [
  { id: "plan-title", label: b("পরিকল্পনা", "Plan") },
  { id: "how-title", label: b("কীভাবে কাজ করে", "How it works") },
  { id: "platforms-title", label: b("প্ল্যাটফর্ম", "Platforms") },
  { id: "harm-title", label: b("ধরন অনুযায়ী", "By type") },
  { id: "tracker-title", label: b("হিসাব", "Tracker") },
  { id: "faq-title", label: b("প্রশ্নোত্তর", "Questions") },
];
