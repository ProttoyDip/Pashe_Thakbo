import type { AbuseType, AgeBand, Bi, Gender, Safety, Who } from "./types";

/**
 * Bondhu's words. Plain, warm Bangla first; English mirrors it. No phone numbers or links here —
 * those only ever come from the verified library or the central emergency list.
 */
const b = (bn: string, en: string): Bi => ({ bn, en });

export const say = {
  welcome1: b("হ্যালো, আমি বন্ধু। আপনার কথা শুনতে এসেছি — কোনো দোষারোপ ছাড়া।", "Hello, I'm Bondhu. I'm here to listen — without any blame."),
  welcome2: b("আমি একটি স্বয়ংক্রিয় সহায়ক, মানুষ নই। যেকোনো প্রশ্ন বাদ দিতে পারেন, আর যখন ইচ্ছা চলে যেতে পারেন।", "I'm an automated assistant, not a person. You can skip any question and leave whenever you like."),
  askSafety: b("একটা প্রশ্ন — আপনি কি এই মুহূর্তে নিরাপদ জায়গায় আছেন?", "One question — are you somewhere safe right now?"),
  unsure: b("ঠিক আছে। বিপদ মনে হলেই ওপরের জরুরি নম্বরে ফোন করতে পারেন। আমরা ধীরে ধীরে এগোই।", "That's okay. If you feel in danger, you can call the emergency numbers at the top. Let's go slowly."),
  askWho: b("আপনি কার জন্য সাহায্য খুঁজছেন?", "Who are you looking for help for?"),
  askAge: b("বয়স জানালে সঠিক পথ দেখাতে পারব। বলতে না চাইলে বাদ দিন।", "Knowing the age helps me show the right route. Skip it if you prefer."),
  askAgeOther: b("যাঁর জন্য সাহায্য খুঁজছেন, তাঁর বয়স কি ১৮-এর কম? বলতে না চাইলে বাদ দিন।", "Is the person you're helping under 18? Skip it if you prefer."),
  askGender: b("চাইলে জানাতে পারেন — এটা শুধু এই সেশনেই থাকে।", "You can share this if you like — it stays only in this session."),
  askStory: b("আমাকে বলুন কী ঘটেছে — নিজের মতো করে, যতটুকু বলতে চান। বা নিচের কোনো একটি বেছে নিন।", "Tell me what happened — in your own words, as much as you want. Or pick one below."),
  thanks: b("বলার জন্য ধন্যবাদ। এটা আপনার দোষ নয়।", "Thank you for telling me. This is not your fault."),
  understood: b("আমার মনে হচ্ছে এর কোনোটির সাথে মিলতে পারে — ঠিক আছে কি না দেখে নিন। একাধিকও বেছে নিতে পারেন।", "I think it may match one of these — please check. You can pick more than one."),
  notSure: b("পুরোপুরি বুঝতে পারিনি — তাতে কোনো সমস্যা নেই। নিচ থেকে যেটা মেলে বেছে নিন।", "I couldn't fully understand — and that's okay. Pick whatever fits below."),
  planReady: b("ধন্যবাদ। আপনার জন্য ছোট্ট একটি পরিকল্পনা তৈরি করেছি। যেকোনো ধাপ বাদ দিতে বা পরে করতে পারেন।", "Thank you. I've made a small plan for you. You can skip any step or do it later."),
  planEmpty: b("এই মুহূর্তে যাচাই করা ধাপ দেখাতে পারছি না। নিচের নম্বরগুলোতে মানুষের সাথে কথা বলতে পারেন।", "I can't show checked steps right now. You can talk to a person on the numbers below."),
  lawsIntro: b("আপনার পরিস্থিতিতে যে আইন প্রযোজ্য হতে পারে, এবং অপরাধীর সর্বোচ্চ শাস্তি:", "Laws that may apply to your situation, and the maximum penalty for the offender:"),
  free: b("এখন যা ইচ্ছা জিজ্ঞেস করতে পারেন — বা শুধু মনের কথা বলতে পারেন।", "Now you can ask anything — or simply share how you feel."),
  changed: b("উত্তর বদলানো হয়েছে। পরিকল্পনাও সেই অনুযায়ী ঠিক করে নিয়েছি।", "Answer changed. I've updated the plan to match."),
  safeAgain: b("আপনি ফিরে এসেছেন। আমরা যেখানে ছিলাম, সেখান থেকে চালিয়ে যাই।", "You're back. Let's continue from where we were."),
  scrubbed: b("আপনার বার্তায় থাকা ফোন নম্বর, ইমেইল বা লিংকের মতো তথ্য প্রক্রিয়ার আগে সরিয়ে রাখা হয়েছে।", "Things like phone numbers, emails or links in your message were removed before processing."),
  maybeId: b("ছোট একটি মনে করিয়ে দেওয়া: পরিচয় চেনা যায় এমন নম্বর বা নাম না লিখলেও চলবে।", "A small reminder: you don't need to write numbers or names that could identify anyone."),
  offline: b("ইন্টারনেট সংযোগ নেই মনে হচ্ছে। আপনার বার্তা এই ডিভাইসেই আছে — কোথাও পাঠানো হয়নি। জরুরি নম্বরগুলো এখনও কাজ করবে।", "It looks like you're offline. Your message stays on this device — nothing was sent. The emergency numbers still work."),
  back: b("সংযোগ ফিরে এসেছে।", "You're back online."),
  timeout: b("বুঝতে একটু বেশি সময় লাগছে, তাই নিজে বেছে নেওয়ার অপশন দেখাচ্ছি।", "Understanding is taking a little long, so here are the options to choose yourself."),
};

export const answerLabel = {
  safety: { safe: b("হ্যাঁ, নিরাপদ আছি", "Yes, I'm safe"), unsure: b("নিশ্চিত নই", "Not sure"), danger: b("না, বিপদে আছি", "No, I'm in danger") } satisfies Record<Safety, Bi>,
  who: { self: b("নিজের জন্য", "For myself"), other: b("কাছের একজনের জন্য", "For someone close") } satisfies Record<Who, Bi>,
  age: { under18: b("১৮-এর কম", "Under 18"), adult: b("১৮ বা তার বেশি", "18 or older") } satisfies Record<AgeBand, Bi>,
  gender: { woman: b("নারী", "Woman"), man: b("পুরুষ", "Man"), other: b("অন্যভাবে পরিচয় দিই", "I describe myself differently") } satisfies Record<Gender, Bi>,
  skip: b("বাদ দিন", "Skip"),
};

export const typeMeta: Record<AbuseType, { title: Bi; desc: Bi }> = {
  sextortion: { title: b("ব্ল্যাকমেইল / সেক্সটরশন", "Blackmail / sextortion"), desc: b("ছবি বা ভিডিও ছড়ানোর হুমকি দিয়ে কিছু দাবি করা।", "Demanding something by threatening to share images or videos.") },
  leaked: { title: b("অনুমতি ছাড়া ছবি ছড়ানো", "Images shared without consent"), desc: b("আপনার সম্মতি ছাড়া ব্যক্তিগত ছবি বা ভিডিও শেয়ার করা।", "Private images or videos shared without your consent.") },
  deepfake: { title: b("এডিট বা ডিপফেক ছবি", "Edited images / deepfake"), desc: b("আপনার মুখ বা কণ্ঠ ব্যবহার করে নকল ছবি, ভিডিও বা অডিও।", "Fake images, video or audio made using your face or voice.") },
  fake: { title: b("ভুয়া প্রোফাইল", "Fake profile"), desc: b("আপনার নাম বা ছবি দিয়ে অ্যাকাউন্ট খোলা।", "An account opened with your name or photos.") },
  hacked: { title: b("অ্যাকাউন্ট হ্যাক", "Hacked account"), desc: b("আপনার অ্যাকাউন্টের নিয়ন্ত্রণ অন্য কেউ নিয়েছে।", "Someone else has taken control of your account.") },
  stalking: { title: b("নজরদারি / স্টকিং", "Stalking"), desc: b("বারবার মেসেজ, নজরদারি বা অবস্থান ট্র্যাক করা।", "Repeated messages, watching or tracking your location.") },
  threats: { title: b("হুমকি ও হয়রানি", "Threats and harassment"), desc: b("ভয় দেখানো, গালি বা ক্ষতি করার হুমকি।", "Intimidation, abuse or threats of harm.") },
  doxxing: { title: b("ব্যক্তিগত তথ্য প্রকাশ", "Personal details exposed"), desc: b("ঠিকানা, নম্বর বা ব্যক্তিগত তথ্য প্রকাশ্যে ছড়ানো।", "Your address, number or personal details made public.") },
};

/** Conversation starters → the type they most likely point to (still confirmed by the visitor). */
export const starters: { text: Bi; type: AbuseType | null; who?: "other" }[] = [
  { text: b("কেউ আমার ছবি দিয়ে ব্ল্যাকমেইল করছে।", "Someone is blackmailing me with my photos."), type: "sextortion" },
  { text: b("আমার ছবি অনুমতি ছাড়া ছড়ানো হয়েছে।", "My photos were shared without permission."), type: "leaked" },
  { text: b("আমার নামে ভুয়া প্রোফাইল খোলা হয়েছে।", "A fake profile was opened in my name."), type: "fake" },
  { text: b("আমার অ্যাকাউন্ট হ্যাক হয়েছে।", "My account has been hacked."), type: "hacked" },
  { text: b("কেউ আমাকে অনলাইনে হুমকি দিচ্ছে।", "Someone is threatening me online."), type: "threats" },
  { text: b("কেউ আমার ব্যক্তিগত তথ্য প্রকাশ করেছে।", "Someone exposed my personal information."), type: "doxxing" },
  { text: b("কেউ আমার ছবি এডিট করেছে।", "Someone edited my photos."), type: "deepfake" },
  { text: b("আমি একজন কাছের মানুষকে সাহায্য করতে চাই।", "I want to help someone close to me."), type: null, who: "other" },
  { text: b("আমি শুধু কারো সাথে কথা বলতে চাই।", "I just want to talk to someone."), type: null },
];

export const sentenceStarters: Bi[] = [
  b("আমার সাথে অনলাইনে এমন কিছু হচ্ছে যা…", "Something is happening to me online that…"),
  b("কেউ আমাকে…", "Someone is…"),
  b("আমি ভয় পাচ্ছি কারণ…", "I'm scared because…"),
  b("ঠিক বুঝতে পারছি না, কিন্তু…", "I'm not sure, but…"),
];
