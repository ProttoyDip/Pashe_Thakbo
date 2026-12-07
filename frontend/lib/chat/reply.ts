import { matches } from "../resources/search.ts";
import type { Resource } from "../resources/types";
import { publishable } from "./plan.ts";
import type { AgeBand, Bi } from "./types";

/**
 * Free conversation after the plan. Rule-based and source-bound: Bondhu answers in simple Bangla,
 * and any factual pointer is a verified library item (shown with its source and checked date).
 * It never gives individual legal advice, never promises outcomes, never pushes a complaint.
 */

const b = (bn: string, en: string): Bi => ({ bn, en });

export type Reply = { text: Bi; resIds: string[]; tool?: "evidence" | "takedown" | "complaint" | "help" | "library" | "family" };

const intents: { re: RegExp; reply: (age?: AgeBand | null) => Reply }[] = [
  {
    re: /প্রমাণ|স্ক্রিনশট|evidence|screenshot|proof|proman/i,
    reply: () => ({ text: b("প্রমাণ রাখার সহজ নিয়মগুলো এখানে আছে। ‘প্রমাণ কিট’ টুলে চেকলিস্টও পাবেন।", "Here are simple ways to keep evidence. The ‘Evidence kit’ tool has a checklist too."), resIds: ["guide-evidence"], tool: "evidence" }),
  },
  {
    re: /হ্যাক|পাসওয়ার্ড|hack|password|login|লগইন/i,
    reply: () => ({ text: b("অ্যাকাউন্ট উদ্ধার ও সুরক্ষার যাচাই করা ধাপগুলো দেখুন।", "Here are checked steps to recover and protect an account."), resIds: ["guide-recovery", "guide-2sv"] }),
  },
  {
    re: /গোপনীয়|প্রাইভেসি|সেভ হয়|কেউ জানবে|কোথায় যায়|privacy|\bstored?\b|my data/i,
    reply: () => ({
      text: b(
        "আপনার বার্তাগুলো এই পাতার মেমরিতেই থাকে, কথোপকথন হিসেবে কোথাও সেভ হয় না। পাতা বন্ধ বা রিফ্রেশ করলে সব মুছে যায়। ওপরের ‘গোপনীয়তা’ বোতামে বিস্তারিত আছে।",
        "Your messages stay in this page's memory and aren't saved as a conversation. Closing or refreshing the page clears them. The ‘Privacy’ button at the top has details.",
      ),
      resIds: [],
    }),
  },
  {
    re: /সরানো|সরাতে|মুছে|ডিলিট|\bremov|\bdelet|take ?down|soran/i,
    reply: (age) => ({
      text: b("ছবি সরানোর চেষ্টা করার পথ আছে — তবে সরানো নিশ্চিত নয়। ‘কনটেন্ট সরানোর গাইড’ টুলে আপনার বয়স অনুযায়ী সঠিক পথ দেখাবে।", "There are ways to try to remove images — but removal isn't guaranteed. The ‘Takedown guide’ tool shows the right route for your age."),
      resIds: [age === "under18" ? "takeitdown" : age === "adult" ? "stopncii" : "guide-removal"],
      tool: "takedown",
    }),
  },
  {
    re: /রিপোর্ট|ফেসবুক|ইনস্টাগ্রাম|প্ল্যাটফর্ম|report|facebook|instagram|tiktok|platform/i,
    reply: (age) => ({ text: b("প্রতিটি প্ল্যাটফর্মের নিজস্ব রিপোর্ট অপশন আছে। ‘কনটেন্ট সরানোর গাইড’ টুলে প্ল্যাটফর্মের অফিসিয়াল পাতা পাবেন।", "Each platform has its own report option. The ‘Takedown guide’ tool links to the official pages."), resIds: [age === "under18" ? "takeitdown" : "guide-removal"], tool: "takedown" }),
  },
  {
    re: /অভিযোগ|পুলিশ|মামলা|জিডি|complain|police|\bcase\b|\bgd\b|mamla|ovijog/i,
    reply: () => ({
      text: b("অভিযোগ করবেন কি না — সেটা পুরোপুরি আপনার সিদ্ধান্ত। চাইলে আগে বিনামূল্যে আইনি পরামর্শ নিতে পারেন। প্রস্তুতির ধাপগুলো এখানে।", "Whether to file a complaint is entirely your decision. You can get free legal advice first. Here's how to prepare."),
      resIds: ["guide-pcsw", "nlaso"],
      tool: "complaint",
    }),
  },
  {
    re: /আইন|অধিকার|আইনজীবী|উকিল|ধারা|\blaws?\b|\blegal\b|\brights?\b|\blawyer|\bain\b|odhikar/i,
    reply: () => ({
      text: b("আমি আইনি পরামর্শ দিতে পারি না, তবে বিনামূল্যে আইনি সহায়তা নেওয়া যায়। ‘আইন ও অধিকার’ পাতায় যাচাই করা তথ্য আছে।", "I can't give legal advice, but free legal aid is available. The ‘Law and rights’ page has checked information."),
      resIds: ["nlaso", "blast"],
    }),
  },
  {
    re: /পরিবার|আম্মু|আব্বু|বাবা-মা|মেয়েকে|বোনকে|বন্ধুকে|family|mother|sister|friend|parent|daughter/i,
    reply: () => ({ text: b("কাছের কাউকে পাশে চাইলে বা কাউকে সাহায্য করতে চাইলে ‘পরিবারের জন্য পরামর্শ’ টুলটি দেখুন।", "If you want someone close beside you, or want to help someone, see the ‘Family coach’ tool."), resIds: ["helpline109"], tool: "family" }),
  },
];

/** Feelings: validate, vary the wording, gently offer a person to talk to. */
const feelings = /ভয়|কষ্ট|খারাপ লাগ|লজ্জা|একা|কান্না|কাঁদ|অস্থির|ঘুম আস|ক্লান্ত|scared|afraid|sad|ashamed|alone|lonely|cry|anxious|tired|bhoy|kosto|lojja|eka/i;
const validations: Bi[] = [
  b("এমন অনুভূতি হওয়াটা খুব স্বাভাবিক। আপনি যা অনুভব করছেন, তা গুরুত্বপূর্ণ।", "Feeling this way is very understandable. What you feel matters."),
  b("এটা ভারী একটা সময়। একটু থেমে শ্বাস নেওয়াও ঠিক আছে।", "This is a heavy time. It's okay to pause and breathe."),
  b("আপনি একা নন। চাইলে প্রশিক্ষিত কারও সাথে কথা বলতে পারেন।", "You're not alone. If you like, you can talk to someone trained."),
  b("যা ঘটেছে তার জন্য আপনি দায়ী নন।", "You are not responsible for what happened."),
];
const thanks = /ধন্যবাদ|থ্যাংক|thank|thanks|dhonnobad/i;

export function replyTo(text: string, resources: Resource[], turn: number, age?: AgeBand | null): Reply {
  const pub = resources.filter(publishable);
  const ok = (ids: string[]) => ids.filter((id) => pub.some((r) => r.id === id && !(r.adultsOnly && age === "under18")));

  if (feelings.test(text)) return { text: validations[turn % validations.length], resIds: ok(turn % 2 === 0 ? ["care-counselling"] : []) };
  if (thanks.test(text)) return { text: b("আপনাকেও ধন্যবাদ। যেকোনো সময় ফিরে আসতে পারেন।", "Thank you too. You can come back any time."), resIds: [] };
  for (const i of intents) {
    if (i.re.test(text)) {
      const r = i.reply(age);
      return { ...r, resIds: ok(r.resIds) };
    }
  }
  // otherwise: look the words up in the verified library
  const found = pub.filter((r) => matches(r, text) && !(r.adultsOnly && age === "under18")).slice(0, 2);
  return found.length
    ? { text: b("এ বিষয়ে যাচাই করা লাইব্রেরিতে এগুলো পেয়েছি।", "I found these in the checked library."), resIds: found.map((r) => r.id) }
    : {
        text: b("আমি মন দিয়ে শুনছি। এ বিষয়ে আমার কাছে যাচাই করা তথ্য নেই, তাই আন্দাজে কিছু বলব না। চাইলে প্রশিক্ষিত কারও সাথে কথা বলতে পারেন।", "I'm listening. I don't have checked information on this, so I won't guess. If you like, you can talk to someone trained."),
        resIds: ok(["helpline109"]),
      };
}
