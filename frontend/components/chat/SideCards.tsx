"use client";

import { BadgeCheck, Ear, Keyboard, Languages, ListChecks, LockKeyhole, UserRoundX } from "lucide-react";
import { tx, useLang } from "@/components/resources/shared";
import type { Bi } from "@/lib/chat/types";

/**
 * Side cards beside the chat. They are deliberately still — nothing changes or moves on its own;
 * rows only lift gently on hover/focus.
 */

const b = (bn: string, en: string): Bi => ({ bn, en });

const helps: { Icon: typeof Ear; t: Bi; d: Bi }[] = [
  { Icon: Ear, t: b("মন দিয়ে শোনে", "Listens closely"), d: b("দোষ না দিয়ে, আপনার গতিতে।", "Without blame, at your pace.") },
  { Icon: ListChecks, t: b("ছোট পরিকল্পনা দেয়", "Makes a small plan"), d: b("যেকোনো ধাপ বাদ দেওয়া যায়।", "Any step can be skipped.") },
  { Icon: BadgeCheck, t: b("যাচাই করা সহায়তা দেখায়", "Shows checked help"), d: b("প্রতিটি তথ্যের সূত্র ও তারিখসহ।", "Each with its source and date.") },
  { Icon: LockKeyhole, t: b("কথা সেভ করে না", "Doesn't save your chat"), d: b("পাতা বন্ধ করলেই সব মুছে যায়।", "Close the page and it's gone.") },
];

/** "What Bondhu can do" — four calm rows. */
export function HowBondhuHelps() {
  const lang = useLang();
  return (
    <div className="rounded-2xl border border-line bg-linear-to-br from-mint via-sage to-cream-2 p-3 shadow-soft">
      <p className="text-[12.5px] font-bold text-teal-dark">{lang === "bn" ? "বন্ধু যা করতে পারে" : "What Bondhu can do"}</p>
      <ul className="mt-1.5 space-y-0.5">
        {helps.map((h) => (
          <li key={h.t.en} className="group flex items-start gap-2 rounded-xl px-1.5 py-1 transition duration-300 hover:bg-white hover:shadow-soft">
            <span className="grid size-6 shrink-0 place-items-center rounded-lg bg-teal text-white transition-transform duration-300 group-hover:scale-105">
              <h.Icon className="size-3.5" aria-hidden="true" />
            </span>
            <span className="min-w-0">
              <span className="block text-[12.5px] font-bold leading-snug text-heading">{tx(h.t, lang)}</span>
              <span className="block text-[11.5px] leading-snug text-muted">{tx(h.d, lang)}</span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

const tips: { Icon: typeof Languages; t: Bi }[] = [
  { Icon: Languages, t: b("বাংলা, বাংলিশ বা ইংরেজি — যেভাবে সুবিধা, সেভাবে লিখুন।", "Bangla, Banglish or English — write however is easiest.") },
  { Icon: UserRoundX, t: b("কারও নাম বা নম্বর লিখতে হবে না।", "You don't need to write anyone's name or number.") },
  { Icon: Keyboard, t: b("Esc চাপলে সাথে সাথে পাতা বদলে যায়।", "Press Esc to leave the page instantly.") },
];

/** Gentle writing tips. */
export function WriteTips() {
  const lang = useLang();
  return (
    <div className="rounded-2xl border border-line bg-peach p-3 shadow-soft">
      <p className="text-[12.5px] font-bold text-teal-dark">{lang === "bn" ? "লেখার আগে মনে রাখুন" : "Before you write"}</p>
      <ul className="mt-1.5 space-y-0.5">
        {tips.map((x) => (
          <li key={x.t.en} className="group flex items-start gap-2 rounded-xl px-1 py-0.5 text-[11.5px] leading-snug text-ink transition duration-300 hover:bg-white/70">
            <span className="grid size-6 shrink-0 place-items-center rounded-lg bg-white text-teal transition-colors duration-300 group-hover:bg-teal group-hover:text-white">
              <x.Icon className="size-3" aria-hidden="true" />
            </span>
            <span className="pt-0.5">{tx(x.t, lang)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
