"use client";

import { Check, Printer, RotateCcw, ShieldCheck } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { SectionHeading } from "./shared";

/** Optional preparation checklist. State lives only in this component — never stored or sent. */
export function PrepChecklist() {
  const t = useTranslations("legalPage");
  const locale = useLocale();
  const items = t.raw("checklist.items") as string[];
  const [done, setDone] = useState<boolean[]>(() => items.map(() => false));
  const [confirmPrint, setConfirmPrint] = useState(false);
  const count = done.filter(Boolean).length;
  const pct = count / items.length;
  const num = new Intl.NumberFormat(locale === "bn" ? "bn-BD" : "en");

  const doPrint = () => {
    setConfirmPrint(false);
    document.documentElement.classList.add("print-checklist");
    const off = () => document.documentElement.classList.remove("print-checklist");
    window.addEventListener("afterprint", off, { once: true });
    window.print();
    setTimeout(off, 1500);
  };

  return (
    <section aria-labelledby="prep-title" className="h-full">
      <div data-print-area className="flex h-full flex-col rounded-3xl border border-line bg-white p-5 shadow-soft sm:p-7">
        <div className="flex items-start justify-between gap-4">
          <SectionHeading id="prep-title" title={t("checklist.title")} subtitle={t("checklist.optional")} />
          {/* progress: a sprout that grows one leaf per ticked item */}
          <div className="relative h-24 w-20 shrink-0" aria-hidden="true">
            <svg viewBox="0 0 80 96" className="absolute inset-0 overflow-visible">
              <path d="M18 92h44l-4-16H22Z" fill="#f28e76" />
              <rect x="14" y="72" width="52" height="7" rx="3.5" fill="#fcede5" stroke="#f28e76" />
              <motion.path d="M40 74V14" stroke="#176f65" strokeWidth="3.5" strokeLinecap="round" initial={false} animate={{ pathLength: Math.max(0.08, pct) }} transition={{ type: "spring", stiffness: 90, damping: 18 }} />
              {items.map((_, k) => {
                const y = 66 - k * 8;
                const left = k % 2 === 0;
                return (
                  <motion.path
                    key={k}
                    d={left ? `M40 ${y}c-8 0-16-4-18-12 8-1 15 3 18 12Z` : `M40 ${y}c8 0 16-4 18-12-8-1-15 3-18 12Z`}
                    fill={k % 3 === 0 ? "#176f65" : "#dcece5"}
                    stroke="#176f65"
                    strokeWidth="1"
                    initial={false}
                    animate={{ scale: k < count ? 1 : 0, opacity: k < count ? 1 : 0 }}
                    style={{ transformOrigin: `40px ${y}px` }}
                    transition={{ type: "spring", stiffness: 260, damping: 14 }}
                  />
                );
              })}
            </svg>
            <span className="absolute -bottom-5 left-1/2 -translate-x-1/2 whitespace-nowrap text-[13px] font-bold text-heading">
              {num.format(count)}/{num.format(items.length)}
            </span>
          </div>
        </div>
        <p className="sr-only" aria-live="polite">
          {t("checklist.progress", { done: count, total: items.length })}
        </p>

        <ul className="mt-5 space-y-2">
          {items.map((label, i) => (
            <li key={label}>
              <label className={`flex cursor-pointer items-center gap-3 rounded-2xl border px-4 py-2.5 transition-colors ${done[i] ? "border-teal/30 bg-sage" : "border-line bg-white hover:border-teal/30"}`}>
                <input type="checkbox" className="peer sr-only" checked={done[i]} onChange={() => setDone((d) => d.map((v, k) => (k === i ? !v : v)))} />
                <span className={`grid size-6 shrink-0 place-items-center rounded-lg border-2 transition-colors peer-focus-visible:ring-4 peer-focus-visible:ring-teal/20 ${done[i] ? "border-teal bg-teal text-white" : "border-line bg-white"}`}>
                  <AnimatePresence>{done[i] && <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }}><Check className="size-4" strokeWidth={3} aria-hidden="true" /></motion.span>}</AnimatePresence>
                </span>
                <span className={`text-[15px] ${done[i] ? "text-heading" : "text-ink"}`}>{label}</span>
              </label>
            </li>
          ))}
        </ul>

        <AnimatePresence>
          {count === items.length && (
            <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="relative mt-4 overflow-hidden rounded-2xl bg-mint px-4 py-3 text-[14.5px] font-semibold text-teal-dark">
              {[0, 1, 2, 3, 4].map((k) => (
                <motion.span key={k} aria-hidden="true" className="absolute text-coral" style={{ left: `${12 + k * 18}%`, bottom: 0 }} initial={{ y: 10, opacity: 0 }} animate={{ y: -46, opacity: [0, 1, 0] }} transition={{ duration: 1.6, delay: k * 0.15 }}>
                  ♥
                </motion.span>
              ))}
              {t("checklist.complete")}
            </motion.div>
          )}
        </AnimatePresence>

        <p className="mt-4 flex items-start gap-2 text-[13px] text-muted">
          <ShieldCheck className="mt-0.5 size-4 shrink-0 text-teal" aria-hidden="true" />
          {t("checklist.privacy")}
        </p>

        <div className="mt-auto flex flex-wrap gap-2 pt-5 print:hidden">
          <button type="button" onClick={() => setDone(items.map(() => false))} className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-line px-4 text-[14px] font-semibold text-teal hover:bg-sage">
            <RotateCcw className="size-4" aria-hidden="true" />
            {t("checklist.reset")}
          </button>
          <button type="button" onClick={() => setConfirmPrint(true)} className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-teal px-4 text-[14px] font-semibold text-white hover:bg-teal-600">
            <Printer className="size-4" aria-hidden="true" />
            {t("checklist.print")}
          </button>
        </div>
        <AnimatePresence>
          {confirmPrint && (
            <motion.div role="alertdialog" aria-label={t("checklist.print")} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mt-3 rounded-2xl border border-sun bg-sun/35 p-4 print:hidden">
              <p className="text-[14px] leading-relaxed text-teal-dark">{t("checklist.printWarn")}</p>
              <div className="mt-3 flex gap-2">
                <button type="button" onClick={doPrint} className="rounded-full bg-teal px-4 py-2 text-[13.5px] font-semibold text-white">{t("checklist.printGo")}</button>
                <button type="button" onClick={() => setConfirmPrint(false)} className="rounded-full border border-line bg-white px-4 py-2 text-[13.5px] font-semibold text-teal">{t("checklist.cancel")}</button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </section>
  );
}
