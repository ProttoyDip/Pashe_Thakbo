"use client";

import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { lockScroll } from "@/lib/smoothScroll";

/**
 * Five-step walkthrough of a FICTIONAL case (no real survivor data). Lazy-loaded.
 * Esc closes the dialog (and is stopped there, so it never triggers quick exit).
 */
export default function ExampleDialog({ onClose }: { onClose: () => void }) {
  const t = useTranslations("howTo");
  const locale = useLocale();
  const steps = t.raw("dialog.steps") as { title: string; body: string }[];
  const [i, setI] = useState(0);
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const opener = useRef<Element | null>(null);
  const num = new Intl.NumberFormat(locale === "bn" ? "bn-BD" : "en");

  useEffect(() => {
    opener.current = document.activeElement;
    lockScroll(true);
    panelRef.current?.focus();
    return () => {
      lockScroll(false);
      (opener.current as HTMLElement | null)?.focus?.();
    };
  }, []);

  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      onClose();
      return;
    }
    if (e.key === "ArrowRight") setI((v) => Math.min(v + 1, steps.length - 1));
    if (e.key === "ArrowLeft") setI((v) => Math.max(v - 1, 0));
    if (e.key === "Tab") {
      // keep focus inside the dialog
      const f = panelRef.current?.querySelectorAll<HTMLElement>("button:not([disabled])");
      if (!f || f.length === 0) return;
      const first = f[0];
      const last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
  };

  const last = i === steps.length - 1;

  return (
    <div className="fixed inset-0 z-60 grid place-items-center p-4" onKeyDown={onKey} data-lenis-prevent>
      <motion.div
        className="absolute inset-0 bg-teal-dark/45 backdrop-blur-sm"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        onClick={onClose}
        aria-hidden="true"
      />
      <motion.div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className="relative w-full max-w-lg overflow-hidden rounded-3xl border border-line bg-cream shadow-lift outline-none"
        initial={{ opacity: 0, y: 24, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
      >
        <div className="flex items-start justify-between gap-3 border-b border-line bg-white px-5 py-4">
          <div>
            <p className="inline-flex rounded-full bg-sun px-2.5 py-0.5 text-[12px] font-bold text-teal-dark">{t("dialog.title")}</p>
            <p id={titleId} className="mt-1.5 text-[14px] leading-snug text-muted">
              {t("dialog.intro")}
            </p>
          </div>
          <button type="button" onClick={onClose} aria-label={t("dialog.close")} className="grid size-10 shrink-0 place-items-center rounded-full border border-line text-teal hover:bg-sage">
            <X className="size-5" aria-hidden="true" />
          </button>
        </div>

        {/* progress */}
        <div className="flex gap-1.5 px-5 pt-4" aria-hidden="true">
          {steps.map((_, k) => (
            <span key={k} className={`h-1.5 flex-1 rounded-full transition-colors duration-300 ${k <= i ? "bg-teal" : "bg-mint"}`} />
          ))}
        </div>

        <div className="min-h-52 px-5 pb-2 pt-4" aria-live="polite">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div key={i} initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -16 }} transition={{ duration: 0.18 }}>
              <p className="text-[13px] font-semibold text-coral-ink">{t("dialog.stepOf", { n: num.format(i + 1), total: num.format(steps.length) })}</p>
              <h3 className="mt-1 text-[20px] font-bold text-heading">{steps[i].title}</h3>
              <p className="mt-2 text-[15.5px] leading-relaxed text-ink/90">{steps[i].body}</p>
            </motion.div>
          </AnimatePresence>
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-line bg-white px-5 py-3.5">
          <button
            type="button"
            onClick={() => setI((v) => Math.max(v - 1, 0))}
            disabled={i === 0}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-line px-4 text-[14.5px] font-semibold text-teal hover:bg-sage disabled:opacity-40"
          >
            <ChevronLeft className="size-4" aria-hidden="true" />
            {t("dialog.prev")}
          </button>
          <button
            type="button"
            onClick={() => (last ? onClose() : setI((v) => v + 1))}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-teal px-5 text-[14.5px] font-semibold text-white hover:bg-teal-600"
          >
            {last ? t("dialog.done") : t("dialog.next")}
            {!last && <ChevronRight className="size-4" aria-hidden="true" />}
          </button>
        </div>
      </motion.div>
    </div>
  );
}
