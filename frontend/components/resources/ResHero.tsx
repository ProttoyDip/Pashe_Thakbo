"use client";

import { BookOpen, CalendarCheck, HandHeart, ListChecks, PhoneCall } from "lucide-react";
import { motion } from "motion/react";
import { Leaf } from "@/components/animations/Decor";
import { formatDate } from "@/components/legal/shared";
import { ui } from "@/lib/resources/ui";
import { HeroScenes, RevealWords, RotatingWords } from "./Scenes";
import { StatStrip, type HeroStats } from "./StatStrip";
import { tx, useLang } from "./shared";


const heroWords = [
  { bn: "নিরাপদে", en: "safely" },
  { bn: "নিজের গতিতে", en: "at your own pace" },
  { bn: "গোপনীয়ভাবে", en: "privately" },
  { bn: "ধাপে ধাপে", en: "step by step" },
];

/** Friendly original Bondhu character (brand colours only). */
export function BondhuFigure({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 200 220" className={className} aria-hidden="true">
      <ellipse cx="100" cy="208" rx="58" ry="8" fill="#164B49" opacity="0.12" />
      {/* sprout */}
      <path d="M100 42 C100 26 104 16 112 8" stroke="#176F65" strokeWidth="5" fill="none" strokeLinecap="round" />
      <path d="M112 8 C128 2 140 10 138 22 C124 26 114 20 112 8Z" fill="#9CC9B8" />
      <path d="M104 22 C92 10 78 12 76 24 C88 30 98 30 104 22Z" fill="#DCECE5" stroke="#176F65" strokeWidth="2" />
      {/* body */}
      <path d="M30 130 C30 76 62 40 100 40 C138 40 170 76 170 130 C170 176 140 200 100 200 C60 200 30 176 30 130Z" fill="#164B49" />
      <path d="M48 128 C48 90 72 62 100 62 C128 62 152 90 152 128 C152 160 130 182 100 182 C70 182 48 160 48 128Z" fill="#176F65" />
      {/* eyes */}
      <rect x="74" y="104" width="16" height="26" rx="8" fill="#fff" />
      <rect x="110" y="104" width="16" height="26" rx="8" fill="#fff" />
      <circle cx="83" cy="114" r="4" fill="#164B49" />
      <circle cx="119" cy="114" r="4" fill="#164B49" />
      {/* cheeks + smile */}
      <circle cx="64" cy="140" r="8" fill="#F28E76" opacity="0.7" />
      <circle cx="136" cy="140" r="8" fill="#F28E76" opacity="0.7" />
      <path d="M88 146 Q100 158 112 146" stroke="#fff" strokeWidth="5" fill="none" strokeLinecap="round" />
      {/* waving arm */}
      <path d="M160 120 C178 108 186 92 182 80" stroke="#164B49" strokeWidth="14" fill="none" strokeLinecap="round" className="origin-[160px_120px] animate-wiggle" />
    </svg>
  );
}

type Props = {
  checkedOn: string;
  stats: HeroStats;
};

export function ResHero({ checkedOn, stats }: Props) {
  const lang = useLang();

  return (
    <section id="overview" aria-labelledby="res-title" className="relative isolate overflow-hidden">
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-linear-to-b from-cream-2 via-cream to-cream" />
      <Leaf className="absolute left-[2%] top-10 w-7 text-teal/30 animate-sway" />
      <Leaf className="absolute right-[44%] top-24 hidden w-5 rotate-45 text-coral/40 animate-drift lg:block" />
      <Leaf className="absolute bottom-6 left-[38%] w-6 -rotate-12 text-teal/25 animate-float" />

      <div className="mx-auto grid max-w-384 items-center gap-8 px-4 pb-8 pt-8 sm:px-6 lg:grid-cols-[1.25fr_1fr] lg:px-10 lg:pb-12 lg:pt-12 xl:px-18">
        <div className="min-w-0">
          <motion.p initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="flex w-fit items-center gap-2 rounded-full bg-mint px-3 py-1 text-[13.5px] font-semibold text-teal">
            <BookOpen className="size-4" aria-hidden="true" />
            {tx(ui.hero.eyebrow, lang)}
          </motion.p>
          <motion.h1
            id="res-title"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.05 }}
            className="mt-3 text-[clamp(2rem,4.6vw,3.4rem)] font-bold leading-[1.15] text-heading"
          >
            <RevealWords text={tx(ui.hero.title, lang)} delay={0.1} />
            <span className="mt-1 block text-[0.62em] leading-tight text-heading/90">
              {lang === "bn" ? "জানুন " : "Learn "}
              <RotatingWords words={heroWords.map((w) => w[lang])} />
            </span>
          </motion.h1>
          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.15 }} className="mt-3 max-w-xl text-[16px] leading-relaxed text-muted">
            {tx(ui.hero.desc, lang)}
          </motion.p>

          <HowItWorks />

          {/* live numbers from the library itself — nothing hard-coded */}
          <StatStrip stats={stats} />
          <p className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-sun/60 px-3 py-1 text-[12.5px] font-semibold text-teal-dark">
            <CalendarCheck className="size-4" aria-hidden="true" />
            {tx(ui.hero.checked, lang)}: {formatDate(checkedOn, lang)}
          </p>
        </div>

        <HeroScenes />
      </div>
    </section>
  );
}

const how = [
  { Icon: ListChecks, t: { bn: "বেছে নিন", en: "Choose" }, d: { bn: "আপনার অবস্থার সাথে মেলে এমন বিষয়", en: "What fits your situation" }, tone: "bg-mint" },
  { Icon: BookOpen, t: { bn: "ধাপে ধাপে পড়ুন", en: "Read step by step" }, d: { bn: "সহজ ভাষায়, নিজের গতিতে", en: "Plain words, your own pace" }, tone: "bg-sun/60" },
  { Icon: PhoneCall, t: { bn: "যোগাযোগ করুন", en: "Reach out" }, d: { bn: "ফোন, রিপোর্ট বা আইনি সহায়তা", en: "Call, report or get legal help" }, tone: "bg-peach" },
];

/** "How this page works" — three steps joined by a flowing dashed line. */
function HowItWorks() {
  const lang = useLang();
  return (
    <div className="mt-7">
      <p className="flex items-center gap-1.5 text-[13px] font-bold text-muted">
        <HandHeart className="size-4 text-coral" aria-hidden="true" />
        {lang === "bn" ? "তিনটি সহজ ধাপে" : "In three simple steps"}
      </p>
      <ol className="relative mt-3 grid gap-3 sm:grid-cols-3">
        {/* connector line (desktop) */}
        <svg aria-hidden="true" className="pointer-events-none absolute left-[16%] right-[16%] top-7 hidden h-1 w-[68%] sm:block" preserveAspectRatio="none" viewBox="0 0 100 2">
          <line x1="0" y1="1" x2="100" y2="1" stroke="currentColor" strokeWidth="2" strokeDasharray="3 3" vectorEffect="non-scaling-stroke" className="text-teal/40 animate-dash-flow" />
        </svg>
        {how.map((h, i) => (
          <motion.li
            key={h.t.en}
            initial={{ opacity: 0, y: 18, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ delay: 0.3 + i * 0.15, duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            className="group relative flex items-center gap-3 sm:flex-col sm:text-center"
          >
            <span className={`relative grid size-14 shrink-0 place-items-center rounded-2xl border border-line shadow-soft transition duration-300 group-hover:-translate-y-1 group-hover:rotate-[-6deg] group-hover:shadow-lift ${h.tone}`}>
              <h.Icon className="size-6 text-teal" aria-hidden="true" />
              <span className="absolute -right-2 -top-2 grid size-6 place-items-center rounded-full bg-teal text-[12px] font-bold text-white shadow-soft">
                {(i + 1).toLocaleString(lang === "bn" ? "bn-BD" : "en")}
              </span>
            </span>
            <span>
              <span className="block text-[15px] font-bold text-heading">{tx(h.t, lang)}</span>
              <span className="block text-[12.5px] leading-snug text-muted">{tx(h.d, lang)}</span>
            </span>
          </motion.li>
        ))}
      </ol>
    </div>
  );
}
