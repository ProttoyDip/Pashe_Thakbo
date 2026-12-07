import type { Bi } from "../legal/types";
import { sayPairs } from "./content.ts";

/**
 * Family Coach — a fictional role-play to practise what to say. Rule-based and runs only in the
 * browser: nothing is sent or saved. The "loved one" is a made-up character; Bondhu then gives a
 * short, kind note on each reply. Pure module (tested in coach.test.ts).
 */

const b = (bn: string, en: string): Bi => ({ bn, en });

/** What the fictional loved one says, turn by turn. */
export const script: { line: Bi; options: Bi[] }[] = [
  {
    line: b("আমি একটা কথা বলতে চাই… কেউ আমার ছবি নিয়ে ভয় দেখাচ্ছে। আমার খুব ভয় করছে।", "I need to tell you something… someone is threatening me with my photos. I'm really scared."),
    options: [b("তুমি বলেছ বলে আমি খুশি। আমি তোমার পাশে আছি।", "I'm glad you told me. I'm here for you."), b("তুমি কেন ছবি পাঠিয়েছিলে?", "Why did you send photos?")],
  },
  {
    line: b("তুমি কি রাগ করবে? মনে হচ্ছে সব আমার ভুল…", "Will you be angry? It feels like it's all my fault…"),
    options: [b("এটা তোমার দোষ নয়। যে করেছে, দায় তার।", "This is not your fault. The person who did it is responsible."), b("আগেই বলেছিলাম সাবধান থাকতে।", "I told you to be careful.")],
  },
  {
    line: b("আমি চাই না ফোনটা অন্য কেউ দেখুক।", "I don't want anyone else to look at my phone."),
    options: [b("ঠিক আছে। তুমি চাইলে আমরা একসাথে দেখতে পারি।", "Okay. If you want, we can look at it together."), b("ফোন দাও, আমি দেখছি।", "Give me your phone, I'll handle it.")],
  },
  {
    line: b("এখন আমি কী করব? কাউকে জানাতে ভয় লাগছে।", "What do I do now? I'm scared to tell anyone."),
    options: [b("আমরা একসাথে ঠিক করব। কাকে জানাবে, সেটা তুমিই ঠিক করবে।", "We'll decide together. You choose whom to tell."), b("লোকে কী বলবে?", "What will people say?")],
  },
];

export type Feedback = { tone: "good" | "try" | "neutral"; text: Bi; better?: Bi };

const harmful: { re: RegExp; pair: number }[] = [
  { re: /কেন\s|কেন\?|কেন$|\bwhy\b/i, pair: 0 },
  { re: /বড় ব্যাপার|কিছুই না|কিছু হবে না|\bbig deal\b|not a big/i, pair: 1 },
  { re: /ফোন(?:টা)? দাও|ফোন দিয়ে দাও|give me (?:your |the )?phone|hand (?:me )?(?:your|the) phone/i, pair: 2 },
  { re: /লোকে কী|মানুষ কী বলবে|সমাজ কী|people (?:will )?say|what will people/i, pair: 3 },
  { re: /দেখে নেব|শিক্ষা দেব|মেরে|ছাড়ব না|deal with (?:him|her|them)|teach (?:him|her|them)/i, pair: 4 },
  { re: /আগেই বলেছিলাম|বলেছিলাম না|told you/i, pair: 5 },
  { re: /তোমার(?:ই)? (?:দোষ|ভুল)(?! নয়| না| নেই)|your (?:own )?fault(?!.*\bnot\b)/i, pair: 5 },
];

const supportive = /দোষ নয়|দোষ না|ভুল নয়|বিশ্বাস|পাশে আছি|আমি আছি|খুশি|একসাথে|শান্ত|নিরাপদ|ভয় নেই|তুমিই ঠিক|তোমার সিদ্ধান্ত|not your fault|believe|i'?m here|with you|glad|together|safe|your choice|you decide/i;

const praise: Bi[] = [
  b("চমৎকার! এই কথায় সে আশ্বস্ত বোধ করবে।", "Lovely! This will help them feel reassured."),
  b("খুব ভালো — দোষ না দিয়ে পাশে থাকার কথা বলেছেন।", "Very good — you offered support without blame."),
  b("সুন্দর। সিদ্ধান্ত তার হাতে রাখাটা জরুরি।", "Well done. Keeping decisions in their hands matters."),
];

/** Clear "it isn't your fault" reassurance always counts as support. */
const reassurance = /দোষ নয়|দোষ না|ভুল নয়|not your fault|isn'?t your fault/i;

export function coach(reply: string, turn: number): Feedback {
  if (reassurance.test(reply) && !/কেন|why|told you|আগেই বলেছিলাম/i.test(reply)) return { tone: "good", text: praise[turn % praise.length] };
  const hit = harmful.find((h) => h.re.test(reply));
  if (hit) {
    const p = sayPairs[hit.pair];
    return { tone: "try", text: b(`এভাবে বললে সে দোষী বা একা বোধ করতে পারে। ${p.why.bn}`, `Said this way, they may feel blamed or alone. ${p.why.en}`), better: p.good };
  }
  if (supportive.test(reply)) return { tone: "good", text: praise[turn % praise.length] };
  return {
    tone: "neutral",
    text: b("ভালো চেষ্টা। চাইলে আশ্বাসের একটি কথা যোগ করুন — যেমন, “এটা তোমার দোষ নয়।”", "Good try. You could add a reassuring line — like, “This is not your fault.”"),
  };
}

export const coachUi = {
  title: b("অনুশীলন — কাল্পনিক কথোপকথন", "Practice — a fictional conversation"),
  persona: b("আপনার প্রিয়জন (কাল্পনিক)", "Your loved one (fictional)"),
  coachName: b("বন্ধুর পরামর্শ", "Bondhu's note"),
  intro: b("এটি একটি কাল্পনিক অনুশীলন। প্রিয়জনের কথার উত্তর লিখুন বা নিচের কোনো উত্তর বেছে নিন — বন্ধু প্রতিটি উত্তরের পর একটি ছোট পরামর্শ দেবে।", "This is a fictional practice. Reply to your loved one, or pick a reply below — Bondhu will give a short note after each one."),
  placeholder: b("আপনার উত্তর লিখুন…", "Write your reply…"),
  send: b("পাঠান", "Send"),
  restart: b("আবার শুরু করুন", "Start again"),
  better: b("এভাবে বলে দেখুন", "Try saying"),
  done: b("দারুণ! অনুশীলন শেষ। বাস্তবে কথা বলার সময় ধীরে, শান্তভাবে বলুন — আর মনে রাখুন, শোনাটাই সবচেয়ে বড় সাহায্য।", "Great! Practice complete. When you talk for real, go slowly and calmly — listening is the biggest help."),
  danger: b("আপনার লেখায় বিপদের কথা মনে হচ্ছে। এটা যদি বাস্তব হয়, এখনই জরুরি সহায়তার পাতায় যাচাই করা নম্বর দেখুন।", "Your words sound like real danger. If this is real, see the checked numbers on the emergency page now."),
  privacy: b("কাল্পনিক অনুশীলন — কিছুই সেভ বা কোথাও পাঠানো হয় না।", "Fictional practice — nothing is saved or sent anywhere."),
};
