"use client";

import { Heart } from "lucide-react";
import { motion } from "motion/react";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { useReducedMotionSafe } from "@/hooks/useReducedMotionSafe";

/** Teal band of supportive commitments that light up one after another (not legal statements). */
export function RightsBand() {
  const t = useTranslations("legalPage");
  const lines = t.raw("band") as string[];
  const reduce = useReducedMotionSafe();
  const [active, setActive] = useState(0);
  useEffect(() => {
    if (reduce) return;
    const id = setInterval(() => setActive((a) => (a + 1) % lines.length), 2400);
    return () => clearInterval(id);
  }, [reduce, lines.length]);

  return (
    <section aria-label={t("bandNote")} className="mx-auto max-w-384 px-4 pt-12 sm:px-6 lg:px-10 lg:pt-16 xl:px-18">
      <div className="relative overflow-hidden rounded-4xl bg-teal-dark px-5 py-8 shadow-lift sm:px-10">
        <span aria-hidden="true" className="absolute -right-16 -top-16 size-56 rounded-full bg-teal/60 blur-3xl" />
        <span aria-hidden="true" className="absolute -bottom-20 -left-10 size-56 rounded-full bg-coral/20 blur-3xl" />
        <ul className="relative grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {lines.map((line, i) => (
            <motion.li
              key={line}
              animate={{ scale: active === i ? 1.04 : 1, opacity: active === i ? 1 : 0.72 }}
              transition={{ type: "spring", stiffness: 240, damping: 20 }}
              className={`flex items-center gap-2.5 rounded-2xl border px-4 py-3.5 text-[15.5px] font-semibold transition-colors duration-500 ${
                active === i ? "border-sun/50 bg-white/12 text-sun" : "border-white/10 bg-white/5 text-mint"
              }`}
            >
              <Heart className={`size-4 shrink-0 ${active === i ? "fill-coral text-coral" : "text-mint/60"}`} aria-hidden="true" />
              {line}
            </motion.li>
          ))}
        </ul>
        <p className="relative mt-4 text-center text-[12.5px] text-mint/80">{t("bandNote")}</p>
      </div>
    </section>
  );
}
