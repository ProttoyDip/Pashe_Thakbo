"use client";

import { ArrowRight, MessageCircleQuestion } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { useReducedMotionSafe } from "@/hooks/useReducedMotionSafe";
import { isPublishable, type FaqAnswer } from "@/lib/legal/types";
import { SectionHeading, SourceChips, useLang } from "./shared";
import { digits } from "@/lib/i18n/digits";

function BondhuFace({ size = "size-9" }: { size?: string }) {
  return (
    <span aria-hidden="true" className={`relative grid shrink-0 place-items-center rounded-full bg-teal-dark ${size}`}>
      <span className="flex gap-1">
        <span className="h-2.5 w-1.5 rounded-full bg-white" />
        <span className="h-2.5 w-1.5 rounded-full bg-white" />
      </span>
    </span>
  );
}

/**
 * FAQ as a conversation with Bondhu. Questions are fixed; answers come only from the verified
 * library (ids "faq-1"…"faq-10"). Unverified answers show a "being reviewed" reply instead.
 */
export function LegalFaq({ answers }: { answers: FaqAnswer[] }) {
  const t = useTranslations("legalPage");
  const lang = useLang();
  const reduce = useReducedMotionSafe();
  const items = t.raw("faq.items") as { q: string }[];
  const [active, setActive] = useState(0);
  const [typing, setTyping] = useState(false);

  // a short "typing" moment each time a new question is asked
  useEffect(() => {
    if (reduce) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- brief typing indicator per question
    setTyping(true);
    const id = setTimeout(() => setTyping(false), 750);
    return () => clearTimeout(id);
  }, [active, reduce]);

  const a = answers.find((x) => x.id === `faq-${active + 1}` && x.status !== "missing_source");
  const ok = a && isPublishable(a);

  return (
    <section aria-labelledby="faq-title" className="mx-auto max-w-384 px-4 pt-14 sm:px-6 lg:px-10 lg:pt-20 xl:px-18">
      <SectionHeading id="faq-title" title={t("faq.title")} center />
      <div className="mx-auto mt-8 grid max-w-6xl gap-5 lg:grid-cols-[1fr_1.15fr]">
        {/* question list */}
        <div className="min-w-0">
          <p className="mb-2 text-[13px] font-semibold text-muted">{t("faq.pick")}</p>
          <ul className="-mx-4 flex gap-2 overflow-x-auto overflow-y-hidden px-4 pb-2 lg:mx-0 lg:flex-col lg:overflow-visible lg:px-0" role="tablist" aria-label={t("faq.title")}>
            {items.map((it, i) => {
              const sel = i === active;
              return (
                <li key={it.q} role="presentation" className="shrink-0 lg:shrink">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={sel}
                    aria-controls="faq-chat"
                    onClick={() => setActive(i)}
                    className={`group flex w-64 items-start gap-2.5 rounded-2xl border px-3.5 py-2.5 text-left transition-all duration-200 lg:w-full ${
                      sel ? "border-teal bg-teal text-white shadow-soft" : "border-line bg-white text-heading hover:-translate-y-0.5 hover:border-teal/40 lg:hover:translate-x-1 lg:hover:translate-y-0"
                    }`}
                  >
                    <MessageCircleQuestion className={`mt-0.5 size-4.5 shrink-0 ${sel ? "text-sun" : "text-coral"}`} aria-hidden="true" />
                    <span className="text-[14.5px] font-semibold leading-snug">{it.q}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>

        {/* conversation */}
        <div id="faq-chat" role="tabpanel" className="relative flex min-h-80 min-w-0 flex-col rounded-[28px] border border-line bg-sage/70 p-4 shadow-soft sm:p-6 lg:mt-7.75">
          <div className="mb-4 flex items-center gap-3 border-b border-line pb-3">
            <BondhuFace />
            <div className="leading-tight">
              <p className="text-[15px] font-bold text-heading">{t("faq.bondhu")}</p>
              <p className="text-[12px] text-teal-dark">{t("faq.title")}</p>
            </div>
          </div>
          <AnimatePresence mode="wait">
            <motion.div key={active} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.15 }} className="mb-5 flex flex-col gap-3" aria-live="polite">
              {/* the visitor's question */}
              <motion.div initial={{ opacity: 0, y: 10, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.3 }} className="ml-auto max-w-[85%]">
                <p className="mb-1 text-right text-[11.5px] font-semibold text-teal-dark">{t("faq.you")}</p>
                <div className="rounded-2xl rounded-br-md bg-teal px-4 py-2.5 text-white shadow-soft">
                  <p className="text-[15px] font-semibold leading-snug">{items[active].q}</p>
                </div>
              </motion.div>

              {/* Bondhu's reply */}
              <div className="flex max-w-[92%] items-end gap-2">
                <BondhuFace size="size-8" />
                {typing ? (
                  <div className="flex items-center gap-1.5 rounded-2xl rounded-bl-md bg-white px-4 py-3 shadow-soft">
                    <span className="sr-only">{t("faq.typing")}</span>
                    {[0, 1, 2].map((k) => (
                      <motion.span key={k} aria-hidden="true" className="size-1.5 rounded-full bg-teal/60" animate={{ y: [0, -4, 0] }} transition={{ duration: 0.7, repeat: Infinity, delay: k * 0.12 }} />
                    ))}
                  </div>
                ) : (
                  <motion.div initial={{ opacity: 0, y: 8, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.3 }} className="rounded-2xl rounded-bl-md bg-white px-4 py-3 shadow-soft">
                    {ok && a ? (
                      <>
                        <p className="text-[15px] leading-relaxed text-ink">{a.answer[lang]}</p>
                        <SourceChips item={a} />
                      </>
                    ) : (
                      <p className="text-[14.5px] leading-relaxed text-teal-dark">{a?.status === "outdated" ? t("outdatedNotice") : t("faq.pending")}</p>
                    )}
                  </motion.div>
                )}
              </div>
            </motion.div>
          </AnimatePresence>

          {/* footer bar — keeps the chat the same height as the question list */}
          <div className="mt-auto flex items-center justify-between gap-3 border-t border-line pt-4">
            <span className="text-[12.5px] font-semibold text-teal-dark">
              {digits(active + 1, lang)} / {digits(items.length, lang)}
            </span>
            <button
              type="button"
              onClick={() => setActive((active + 1) % items.length)}
              className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-[13.5px] font-semibold text-teal shadow-soft transition-colors hover:bg-teal hover:text-white"
            >
              {t("faq.next")}
              <ArrowRight className="size-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
