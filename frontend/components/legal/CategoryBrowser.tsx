"use client";

import { AnimatePresence, motion } from "motion/react";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { isPublishable, type LegalEntry } from "@/lib/legal/types";
import { categoryIds, type CategoryId } from "@/lib/legal/topics";
import { EntryView, ReviewNotice, SectionHeading } from "./shared";

const ease = [0.22, 1, 0.36, 1] as const;

/**
 * A–F categories as an orbit: the chosen category sits in the centre and its subtopics fly
 * out around it. Navigation only — legal statements come from the verified library.
 */
export function CategoryBrowser({ entries }: { entries: LegalEntry[] }) {
  const t = useTranslations("legalPage");
  const num = new Intl.NumberFormat(useLocale() === "bn" ? "bn-BD" : "en");
  const [cat, setCat] = useState<CategoryId>("privacy");
  const inCat = entries.filter((e) => e.categoryId === cat);
  const verifiedCount = inCat.filter(isPublishable).length;
  const subs = t.raw(`categories.items.${cat}.subs`) as string[];

  return (
    <section aria-labelledby="cats-title" className="mx-auto max-w-384 px-4 pt-14 sm:px-6 lg:px-10 lg:pt-20 xl:px-18">
      <SectionHeading id="cats-title" title={t("categories.title")} subtitle={t("categories.subtitle")} center />

      {/* category selector */}
      <div role="tablist" className="-mx-4 mt-8 flex gap-2 overflow-x-auto overflow-y-hidden px-4 pb-2 sm:mx-0 sm:flex-wrap sm:justify-center sm:px-0">
        {categoryIds.map((id) => {
          const selected = id === cat;
          return (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={selected}
              aria-controls="cat-orbit"
              onClick={() => setCat(id)}
              className={`relative flex shrink-0 items-center gap-2 rounded-full py-2 pl-2 pr-4 text-[14.5px] font-semibold transition-colors ${selected ? "text-white" : "bg-white text-heading ring-1 ring-line hover:ring-teal/40"}`}
            >
              {selected && <motion.span layoutId="cat-pill" className="absolute inset-0 rounded-full bg-teal shadow-soft" transition={{ type: "spring", stiffness: 380, damping: 32 }} />}
              <span className={`relative grid size-7 place-items-center rounded-full text-[13px] font-bold ${selected ? "bg-white/20 text-sun" : "bg-mint text-teal"}`}>{t(`categories.items.${id}.letter`)}</span>
              <span className="relative whitespace-nowrap">{t(`categories.items.${id}.title`)}</span>
            </button>
          );
        })}
      </div>

      <AnimatePresence mode="wait">
        <motion.div key={cat} id="cat-orbit" role="tabpanel" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
          {/* orbit (md+) */}
          <div className="relative mx-auto mt-4 hidden h-96 max-w-4xl md:block">
            <span aria-hidden="true" className="absolute left-1/2 top-1/2 size-82.5 -translate-x-1/2 -translate-y-1/2 animate-[spin_60s_linear_infinite] rounded-full border-2 border-dashed border-teal/20" />
            <span aria-hidden="true" className="absolute left-1/2 top-1/2 size-50 -translate-x-1/2 -translate-y-1/2 rounded-full bg-mint/60 blur-xl" />
            <motion.div
              initial={{ scale: 0.6, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: "spring", stiffness: 180, damping: 16 }}
              className="absolute left-1/2 top-1/2 grid size-44 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-teal p-4 text-center text-white shadow-lift ring-8 ring-white"
            >
              <div>
                <span className="mx-auto grid size-10 place-items-center rounded-full bg-white/15 text-[18px] font-bold text-sun">{t(`categories.items.${cat}.letter`)}</span>
                <p className="mt-2 text-[14.5px] font-bold leading-snug">{t(`categories.items.${cat}.title`)}</p>
                <p className="mt-1 text-[11.5px] text-mint">{t("categories.count", { n: num.format(verifiedCount) })}</p>
              </div>
            </motion.div>
            {subs.map((s, i) => {
              const a = (i / subs.length) * Math.PI * 2 - Math.PI / 2;
              const x = 50 + Math.cos(a) * 38;
              const y = 50 + Math.sin(a) * 40;
              return (
                <motion.div
                  key={s}
                  className="absolute"
                  style={{ left: `${x}%`, top: `${y}%` }}
                  initial={{ x: "-50%", y: "-50%", left: "50%", top: "50%", opacity: 0, scale: 0.4 }}
                  animate={{ left: `${x}%`, top: `${y}%`, opacity: 1, scale: 1 }}
                  transition={{ duration: 0.7, delay: 0.1 + i * 0.08, ease }}
                >
                  <div className="animate-float" style={{ animationDelay: `${-i * 1.3}s` }}>
                    <span className="block max-w-47.5 rounded-2xl border border-line bg-white px-4 py-2.5 text-center text-[14px] font-semibold leading-snug text-heading shadow-lift transition-transform hover:scale-105">
                      {s}
                    </span>
                  </div>
                </motion.div>
              );
            })}
          </div>

          {/* list (mobile) */}
          <div className="mt-6 md:hidden">
            <div className="rounded-3xl bg-teal p-4 text-center text-white">
              <p className="text-[16px] font-bold">{t(`categories.items.${cat}.title`)}</p>
              <p className="text-[12px] text-mint">{t("categories.count", { n: num.format(verifiedCount) })}</p>
            </div>
            <p className="mt-4 text-[13px] font-semibold text-muted">{t("categories.subtopics")}</p>
            <ul className="mt-2 grid gap-2">
              {subs.map((s, i) => (
                <motion.li key={s} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.05 }} className="flex items-center gap-2 rounded-xl bg-white px-3.5 py-2.5 text-[14.5px] text-ink ring-1 ring-line">
                  <span className="size-1.5 shrink-0 rounded-full bg-coral" aria-hidden="true" />
                  {s}
                </motion.li>
              ))}
            </ul>
          </div>

          <div className="mx-auto mt-6 max-w-3xl space-y-3">{inCat.length ? inCat.map((e) => <EntryView key={e.id} entry={e} />) : <ReviewNotice />}</div>
        </motion.div>
      </AnimatePresence>
    </section>
  );
}
