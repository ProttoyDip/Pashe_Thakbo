import type { Bi } from "../legal/types";

/**
 * Family Guide content — Pashe Thakbo's own supportive guidance, based on the WHO LIVES approach
 * and the family-path rules in docs/SAFETY.md (believe, stay calm, don't take the phone away,
 * don't confront the abuser alone, keep decisions in their hands). No legal or helpline claims
 * here: numbers and services come only from the verified library.
 * Gender-neutral throughout (সে / তার · they / their).
 */

const b = (bn: string, en: string): Bi => ({ bn, en });

export const fg = {
  eyebrow: b("পরিবারের জন্য", "For families"),
  title: b("পরিবারের জন্য গাইড", "A guide for families"),
  words: [b("শান্ত থাকুন", "stay calm"), b("বিশ্বাস করুন", "believe them"), b("দোষ দেবেন না", "don't blame"), b("পাশে থাকুন", "stay beside them")],
  lead: b("আপনার প্রিয়জন একা নয়। আপনার পাশে থাকাটাই তার জন্য অনেক বড় শক্তি।", "Your loved one is not alone. You being there is a great strength for them."),
  sub: b("কী বলবেন, কী বলবেন না, আর কীভাবে বাস্তব সাহায্য খুঁজবেন — ছোট ছোট ধাপে।", "What to say, what not to say, and how to find real help — in small steps."),
  readTime: b("৫ মিনিটের গাইড", "5-minute guide"),
  iAm: b("আমি তার…", "I am their…"),
  practise: b("বন্ধু-এর সাথে অনুশীলন করুন", "Practise with Bondhu"),
  roleTitle: b("আপনার ভূমিকা অনুযায়ী কিছু পরামর্শ", "Some advice for your role"),
  toc: b("এই গাইডে", "In this guide"),
};

export const roles = ["parent", "sibling", "partner", "friend", "other"] as const;
export type Role = (typeof roles)[number];

export const roleMeta: Record<Role, { label: Bi; tips: Bi[] }> = {
  parent: {
    label: b("মা/বাবা", "Parent"),
    tips: [
      b("রাগ বা লজ্জা নয় — আগে বলুন, আপনি পাশে আছেন।", "Not anger or shame — first say you are with them."),
      b("ফোন কেড়ে নেবেন না বা বাইরে যাওয়া বন্ধ করবেন না; এতে সে আরও একা হয়ে পড়তে পারে।", "Don't take their phone or stop them going out; it can leave them more alone."),
      b("কাকে জানানো হবে, সেটা তার সাথে মিলে ঠিক করুন।", "Decide together whom to tell."),
    ],
  },
  sibling: {
    label: b("ভাই/বোন", "Sibling"),
    tips: [
      b("আপনি হয়তো সবচেয়ে সহজে কথা বলার মানুষ — সেই আস্থা রক্ষা করুন।", "You may be the easiest person to talk to — protect that trust."),
      b("বাবা-মাকে জানানো দরকার মনে হলে আগে তার সাথে কথা বলুন — কখন, কীভাবে।", "If parents should know, talk with them first — when and how."),
      b("ছোটখাটো বাস্তব কাজে সাহায্য করুন, যেমন প্রমাণ গুছিয়ে রাখা।", "Help with small practical tasks, like organising evidence."),
    ],
  },
  partner: {
    label: b("স্বামী/সঙ্গী", "Spouse/partner"),
    tips: [
      b("সন্দেহ বা জেরা নয়, আস্থা দেখান।", "Show trust, not suspicion or questioning."),
      b("তার ফোন বা অ্যাকাউন্টে নিজে ঢুকবেন না; সে চাইলে একসাথে নিরাপত্তা সেটিং দেখুন।", "Don't go into their phone or accounts; if they want, check security settings together."),
      b("সিদ্ধান্ত চাপিয়ে দেবেন না — সে কী চায়, জিজ্ঞেস করুন।", "Don't impose decisions — ask what they want."),
    ],
  },
  friend: {
    label: b("বন্ধু", "Friend"),
    tips: [
      b("সমাধান দেওয়ার আগে জিজ্ঞেস করুন — শুধু শুনব, নাকি সাহায্য করব?", "Before solving, ask — should I just listen, or help?"),
      b("গ্রুপ চ্যাটে বা অন্য বন্ধুদের সঙ্গে আলোচনা করবেন না।", "Don't discuss it in group chats or with other friends."),
      b("পোস্টটি আরও শেয়ার করবেন না — প্রমাণ হিসেবেও না।", "Don't share the post further — not even as proof."),
    ],
  },
  other: {
    label: b("শিক্ষক/অন্য কেউ", "Teacher/someone else"),
    tips: [
      b("শান্ত, আলাদা জায়গায় কথা বলুন; যা বলছে তা বিশ্বাস করুন।", "Talk somewhere calm and private; believe what they share."),
      b("শুধু যাদের জানা প্রয়োজন, তাদেরই জানান।", "Share only with those who need to know."),
      b("নিজে ছবি বা ভিডিও খুঁজে দেখবেন না।", "Don't search for the images yourself."),
    ],
  },
};

export const first10 = {
  id: "first10",
  title: b("প্রথম ১০ মিনিট", "The first 10 minutes"),
  sub: b("সে যখন প্রথম আপনাকে বলে — এই পাঁচটি কাজ সবচেয়ে বেশি কাজে আসে।", "When they first tell you — these five things help most."),
  steps: [
    { icon: "Wind", t: b("শান্ত থাকুন", "Stay calm"), d: b("আপনার প্রতিক্রিয়াই ঠিক করবে, সে আবার আপনাকে বলবে কি না।", "Your reaction decides whether they will confide in you again."), ex: b("“আমি আছি, তাড়াহুড়োর কিছু নেই।”", "“I'm here, there's no rush.”"), more: b("গভীর শ্বাস নিন। রাগ দেখানো, চিৎকার বা কান্নাকাটি তাকে আরও ভয় পাইয়ে দিতে পারে।", "Take a deep breath. Anger, shouting or panic can frighten them more.") },
    { icon: "Ear", t: b("শুনুন ও বিশ্বাস করুন", "Listen and believe"), d: b("কথার মাঝে থামাবেন না; চুপ থাকাও ঠিক আছে।", "Don't interrupt; silence is fine too."), ex: b("“তুমি বলেছ বলে আমি খুশি। আমি তোমাকে বিশ্বাস করি।”", "“I'm glad you told me. I believe you.”"), more: b("খুঁটিনাটি জানতে চাপ দেবেন না। সে যতটুকু বলতে চায়, ততটুকুই যথেষ্ট।", "Don't press for details. What they want to share is enough.") },
    { icon: "HeartHandshake", t: b("দোষ দেবেন না", "Don't blame"), d: b("যা ঘটেছে তার দায় যে করেছে তার।", "What happened is the fault of the person who did it."), ex: b("“এটা তোমার দোষ নয়।”", "“This is not your fault.”"), more: b("‘কেন’ দিয়ে শুরু প্রশ্ন প্রায়ই দোষারোপের মতো শোনায় — সেগুলো এড়িয়ে চলুন।", "Questions starting with ‘why’ often sound like blame — avoid them.") },
    { icon: "ShieldCheck", t: b("এখনকার নিরাপত্তা জানুন", "Check safety now"), d: b("এই মুহূর্তে কোনো বিপদ আছে কি না, শান্তভাবে জিজ্ঞেস করুন।", "Gently ask whether there is any danger right now."), ex: b("“তুমি কি এখন নিরাপদ বোধ করছ?”", "“Do you feel safe right now?”"), more: b("বিপদ মনে হলে জরুরি সহায়তার পাতায় যাচাই করা নম্বর আছে।", "If there is danger, the emergency page has checked numbers.") },
    { icon: "Compass", t: b("সিদ্ধান্ত তার হাতে রাখুন", "Keep decisions in their hands"), d: b("কী করা হবে — রিপোর্ট, অভিযোগ বা অপেক্ষা — একসাথে ঠিক করুন।", "What to do — report, complain or wait — decide together."), ex: b("“এরপর কী করবে, আমরা একসাথে ঠিক করব।”", "“We'll decide the next step together.”"), more: b("নিয়ন্ত্রণ ফিরে পাওয়ার অনুভূতি সেরে ওঠার বড় অংশ।", "Feeling back in control is a big part of recovering.") },
  ],
};

export const sayPairs: { bad: Bi; good: Bi; why: Bi }[] = [
  { bad: b("“তুমি কেন ছবি পাঠিয়েছিলে?”", "“Why did you send that photo?”"), good: b("“তুমি বলেছ বলে আমি খুশি।”", "“I'm glad you told me.”"), why: b("প্রশ্নটা দোষ চাপায়; কৃতজ্ঞতা কথা বলার সাহস বাড়ায়।", "The question places blame; gratitude makes it easier to keep talking.") },
  { bad: b("“এত বড় ব্যাপার না।”", "“It's not a big deal.”"), good: b("“এটা কঠিন, আর তুমি যা অনুভব করছ তা স্বাভাবিক।”", "“This is hard, and what you feel is understandable.”"), why: b("ছোট করে দেখলে সে একা বোধ করে; স্বীকৃতি দিলে ভরসা পায়।", "Minimising leaves them alone; acknowledging gives them confidence.") },
  { bad: b("“ফোন দাও, আমি দেখছি।”", "“Give me your phone, I'll handle it.”"), good: b("“তুমি চাইলে আমরা একসাথে দেখতে পারি।”", "“If you want, we can look at it together.”"), why: b("ফোন কেড়ে নিলে নিয়ন্ত্রণ হারানোর অনুভূতি বাড়ে।", "Taking the phone deepens the feeling of losing control.") },
  { bad: b("“লোকে কী বলবে?”", "“What will people say?”"), good: b("“তোমার নিরাপত্তা আর মন ভালো থাকাটাই আমার কাছে আসল।”", "“Your safety and wellbeing are what matter to me.”"), why: b("লজ্জার কথা চুপ করিয়ে দেয়; যত্নের কথা পাশে থাকার বার্তা দেয়।", "Shame silences; care says you are on their side.") },
  { bad: b("“আমি ওকে দেখে নেব।”", "“I'll deal with that person.”"), good: b("“আমরা নিরাপদ উপায়ে, ঠিক জায়গায় সাহায্য চাইব।”", "“We'll ask for help safely, in the right places.”"), why: b("একা মুখোমুখি হলে বিপদ বাড়তে পারে, প্রমাণও নষ্ট হতে পারে।", "Confronting alone can raise the danger and destroy evidence.") },
  { bad: b("“আগেই বলেছিলাম সাবধান থাকতে।”", "“I told you to be careful.”"), good: b("“যা ঘটেছে তার দায় যে করেছে তার, তোমার নয়।”", "“The person who did this is responsible, not you.”"), why: b("‘আগেই বলেছিলাম’ দোষ ফেরায়; দায় ঠিক জায়গায় রাখলে সে হালকা বোধ করে।", "‘I told you’ turns blame back; placing responsibility rightly brings relief.") },
];

export const never: { icon: string; t: Bi; d: Bi }[] = [
  { icon: "PhoneOff", t: b("ফোন কেড়ে নেওয়া", "Taking their phone"), d: b("এতে সে বিচ্ছিন্ন হয়ে পড়ে, আর আপনার উপর আস্থা কমে।", "It isolates them and weakens their trust in you.") },
  { icon: "MessageSquareX", t: b("জেরা বা দোষারোপ", "Interrogating or blaming"), d: b("‘কেন’, ‘কীভাবে’ প্রশ্নের চাপ তাকে চুপ করিয়ে দিতে পারে।", "Pressure of ‘why’ and ‘how’ questions can silence them.") },
  { icon: "Users", t: b("অনুমতি ছাড়া অন্যদের জানানো", "Telling others without permission"), d: b("আত্মীয় বা পরিচিতদের জানানোর আগে তার সম্মতি নিন।", "Ask their consent before telling relatives or acquaintances.") },
  { icon: "Swords", t: b("একা মুখোমুখি হওয়া", "Confronting the person alone"), d: b("বিপদ বাড়তে পারে, প্রমাণও নষ্ট হতে পারে।", "It can raise the danger and destroy evidence.") },
  { icon: "ImageOff", t: b("ছবি খোঁজা, সেভ বা ফরোয়ার্ড করা", "Searching, saving or forwarding images"), d: b("নিজে ছবি বা ভিডিও দেখবেন না, রাখবেন না, কাউকে পাঠাবেন না।", "Don't view, keep or send the images or videos yourself.") },
  { icon: "Lock", t: b("শাস্তি দেওয়া", "Punishing them"), d: b("বাইরে যাওয়া বা পড়াশোনা বন্ধ করা তাকে আরও একা করে।", "Stopping them going out or studying isolates them further.") },
];
export const neverIntro = b("কারও আস্থা রক্ষা করা বাস্তব সাহায্য খোঁজার মতোই জরুরি।", "Protecting someone's trust matters as much as finding practical help.");

export const helpCards: { icon: string; t: Bi; d: Bi; action: Bi; href: string; tone: string }[] = [
  { icon: "ClipboardCheck", t: b("প্রমাণ গুছিয়ে রাখুন", "Keep the evidence"), d: b("স্ক্রিনশট, লিংক আর তারিখ — নিজের ডিভাইসেই।", "Screenshots, links and dates — on your own device."), action: b("প্রমাণ কিট খুলুন", "Open the evidence kit"), href: "/evidence", tone: "bg-mint" },
  { icon: "ImageOff", t: b("ছবি সরাতে সাহায্য", "Help removing images"), d: b("প্ল্যাটফর্মে রিপোর্ট ও বয়স অনুযায়ী সঠিক সেবা।", "Platform reports and the right service by age."), action: b("কনটেন্ট সরানোর গাইড", "Takedown guide"), href: "/resources#platforms", tone: "bg-peach" },
  { icon: "Scale", t: b("বিনামূল্যে আইনি পরামর্শ", "Free legal advice"), d: b("সিদ্ধান্তের আগে নিজের অধিকার জেনে নিন।", "Know your rights before deciding."), action: b("আইন ও অধিকার", "Law and rights"), href: "/legal#aid-title", tone: "bg-sun/60" },
  { icon: "FileText", t: b("অভিযোগ করতে চাইলে", "If you want to complain"), d: b("নিজের ডিভাইসেই একটি খসড়া লিখে রাখুন।", "Write a draft on your own device."), action: b("অভিযোগের খসড়া", "Complaint draft"), href: "/legal#draft-title", tone: "bg-sage" },
];

export const worry = {
  title: b("কখন বেশি সাহায্য দরকার", "When more help is needed"),
  intro: b("এই লক্ষণগুলো দেখলে একা সামলানোর চেষ্টা করবেন না — প্রশিক্ষিত মানুষের সাহায্য নিন।", "If you notice these signs, don't try to manage alone — get help from trained people."),
  signs: [
    b("নিজের ক্ষতি করার বা ‘বাঁচতে ইচ্ছা না করার’ কথা বলছে", "Talks about hurting themselves or not wanting to live"),
    b("খাওয়া, ঘুম বা দৈনন্দিন কাজ একেবারে বদলে গেছে", "Eating, sleep or daily routine has changed sharply"),
    b("সবার থেকে নিজেকে সরিয়ে নিচ্ছে", "Withdrawing from everyone"),
    b("বাইরে যেতে বা ফোন ধরতে খুব ভয় পাচ্ছে", "Very afraid to go out or pick up the phone"),
  ],
  action: b("এখনই বিপদ মনে হলে জরুরি সহায়তার পাতায় যাচাই করা নম্বর দেখুন।", "If there is danger now, see the checked numbers on the emergency page."),
  link: b("জরুরি সহায়তা", "Emergency help"),
};

export const minor = {
  title: b("১৮ বছরের কম হলে", "If they are under 18"),
  intro: b("শিশু বা কিশোর-কিশোরীর ক্ষেত্রে কিছু বাড়তি সতর্কতা জরুরি।", "Some extra care matters when a child or teenager is involved."),
  dos: [
    b("শান্তভাবে শুনুন ও আশ্বস্ত করুন — সে বিপদে পড়বে না।", "Listen calmly and reassure them they are not in trouble."),
    b("ছবি সরাতে ‘টেক ইট ডাউন’ সেবা ছবি না পাঠিয়েই কাজ করে।", "The ‘Take It Down’ service works without sending the image."),
    b("শিশু সুরক্ষা হেল্পলাইনে যে কেউ শিশুর পক্ষে ফোন করতে পারেন।", "Anyone can call the child helpline on a child's behalf."),
    b("স্কুলে জানাতে চাইলে আগে তার সাথে আলোচনা করুন।", "If you want to tell the school, talk with them first."),
  ],
  avoid: [
    b("ছবি বা ভিডিও দেখা, সেভ, স্ক্রিনশট বা ফরোয়ার্ড করা — কখনো নয়।", "Never view, save, screenshot or forward the images or videos."),
    b("শাস্তি দেওয়া বা ফোন কেড়ে নেওয়া।", "Punishing them or taking their phone."),
    b("অভিযুক্তের সাথে নিজে যোগাযোগ করা।", "Contacting the person responsible yourself."),
  ],
  doTitle: b("যা করতে পারেন", "What you can do"),
  avoidTitle: b("যা করবেন না", "What to avoid"),
};

export const practice = {
  title: b("কথা বলার আগে অনুশীলন করুন", "Practise before you talk"),
  body: b("বাস্তবে কথা বলার আগে এখানে অনুশীলন করতে পারেন।", "You can practise here before the real conversation."),
  warm: b("প্রথমবার ঠিক কথা খুঁজে পাওয়া কঠিন — অনুশীলন করলে সহজ হয়।", "Finding the right words the first time is hard — practice makes it easier."),
  privacy: b("কাল্পনিক অনুশীলন — কিছুই সেভ হয় না। বন্ধু একটি স্বয়ংক্রিয় সহায়ক, মানুষ বা কাউন্সেলর নয়।", "Fictional practice — nothing is saved. Bondhu is an automated assistant, not a person or counsellor."),
};

export const sections = [
  { id: "first10", label: b("প্রথম ১০ মিনিট", "First 10 minutes") },
  { id: "say", label: b("যা বলবেন", "What to say") },
  { id: "never", label: b("যা কখনো করবেন না", "Never do this") },
  { id: "help", label: b("কীভাবে সাহায্য করবেন", "How to help") },
  { id: "worry", label: b("কখন বেশি সাহায্য দরকার", "When more help is needed") },
  { id: "minor", label: b("১৮ বছরের কম হলে", "If under 18") },
  { id: "practice", label: b("অনুশীলন করুন", "Practise") },
];
