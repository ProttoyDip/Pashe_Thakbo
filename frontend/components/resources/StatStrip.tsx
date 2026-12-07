"use client";

import { BookOpenCheck, EyeOff, Flag, PhoneCall, type LucideIcon } from "lucide-react";
import { animate, motion, useInView } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { useReducedMotionSafe } from "@/hooks/useReducedMotionSafe";
import type { Bi } from "@/lib/legal/types";
import { tx, useLang } from "./shared";

export type HeroStats = { services: number; guides: number; platforms: number };

/** Counts up from 0 once it scrolls into view (shows the final value for reduced motion). */
function CountUp({ to, lang }: { to: number; lang: "bn" | "en" }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true });
  const reduce = useReducedMotionSafe();
  const [v, setV] = useState(0);
  useEffect(() => {
    if (!inView || reduce) return;
    const c = animate(0, to, { duration: 1.4, ease: [0.22, 1, 0.36, 1], onUpdate: (x) => setV(Math.round(x)) });
    return () => c.stop();
  }, [inView, reduce, to]);
  return <span ref={ref}>{(reduce ? to : v).toLocaleString(lang === "bn" ? "bn-BD" : "en")}</span>;
}

type Tile = { Icon: LucideIcon; value: number | Bi; label: Bi; tone: string; ring: string };

export function StatStrip({ stats }: { stats: HeroStats }) {
  const lang = useLang();
  const tiles: Tile[] = [
    { Icon: PhoneCall, value: stats.services, label: { bn: "যাচাই করা সেবা ও হেল্পলাইন", en: "Checked services & helplines" }, tone: "bg-mint", ring: "text-teal" },
    { Icon: BookOpenCheck, value: stats.guides, label: { bn: "ধাপে ধাপে গাইড", en: "Step-by-step guides" }, tone: "bg-sun/60", ring: "text-teal-dark" },
    { Icon: Flag, value: stats.platforms, label: { bn: "প্ল্যাটফর্মে রিপোর্টের নির্দেশনা", en: "Platform reporting guides" }, tone: "bg-peach", ring: "text-coral" },
    { Icon: EyeOff, value: { bn: "০", en: "0" }, label: { bn: "কিছুই সেভ হয় না — লগইন লাগে না", en: "Nothing saved — no login" }, tone: "bg-sage", ring: "text-teal" },
  ];
  return (
    <ul className="mt-6 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
      {tiles.map((t, i) => (
        <motion.li
          key={t.label.en}
          initial={{ opacity: 0, y: 16, rotateX: -25 }}
          animate={{ opacity: 1, y: 0, rotateX: 0 }}
          transition={{ delay: 0.35 + i * 0.08, duration: 0.5 }}
          style={{ transformPerspective: 700 }}
          className={`group relative overflow-hidden rounded-2xl border border-line p-3 shadow-soft transition duration-300 hover:-translate-y-1 hover:shadow-lift ${t.tone}`}
        >
          <t.Icon aria-hidden="true" className={`absolute -bottom-2 -right-2 size-14 opacity-15 transition-transform duration-500 group-hover:-rotate-12 group-hover:scale-110 ${t.ring}`} />
          <span className="flex items-center gap-1.5">
            <span className="grid size-8 place-items-center rounded-xl bg-white shadow-soft">
              <t.Icon className={`size-4 ${t.ring}`} aria-hidden="true" />
            </span>
            <span className="text-[26px] font-bold leading-none text-heading">
              {typeof t.value === "number" ? <CountUp to={t.value} lang={lang} /> : tx(t.value, lang)}
            </span>
          </span>
          <span className="relative mt-1.5 block text-[12.5px] font-semibold leading-snug text-teal-dark">{tx(t.label, lang)}</span>
        </motion.li>
      ))}
    </ul>
  );
}
