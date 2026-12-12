"use client";

import { Camera, Clock, ExternalLink, Info, LockKeyhole, ShieldCheck } from "lucide-react";
import { AnimatePresence } from "motion/react";
import { motion } from "@/lib/reveal";
import { useState } from "react";
import { ReviewNotice, SourceChips, StatusBadge } from "@/components/legal/shared";
import { isPublishable, shownStatus } from "@/lib/legal/types";
import type { Audience, Platform } from "@/lib/resources/types";
import { ui } from "@/lib/resources/ui";
import { resIcons, SectionTitle, tx, useLang } from "./shared";

export function PlatformCenter({ platforms, audience, onOpen }: { platforms: Platform[]; audience: Audience | null; onOpen: (id: string) => void }) {
  const lang = useLang();
  const [sel, setSel] = useState(platforms[0]?.id ?? "");
  const p = platforms.find((x) => x.id === sel);
  const minor = audience === "minor";

  return (
    <section id="platforms" aria-labelledby="plat-title" className="scroll-mt-32 pt-16">
      <SectionTitle id="plat-title" title={tx(ui.platforms.title, lang)} sub={tx(ui.platforms.sub, lang)} />
      <div className="mt-6 grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
        <ul role="tablist" aria-labelledby="plat-title" className="grid grid-cols-3 gap-2.5 sm:gap-3" style={{ perspective: 800 }}>
          {platforms.map((x, i) => {
            const Icon = resIcons[x.icon];
            const on = x.id === sel;
            return (
              <li key={x.id} role="presentation">
                <motion.button
                  type="button"
                  role="tab"
                  aria-selected={on}
                  aria-controls="plat-panel"
                  onClick={() => setSel(x.id)}
                  initial={{ opacity: 0, rotateX: -25 }}
                  whileInView={{ opacity: 1, rotateX: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.45, delay: i * 0.04 }}
                  className={`group flex aspect-square w-full flex-col items-center justify-center gap-2 rounded-3xl border p-2 text-center shadow-soft transition-all duration-300 hover:-translate-y-1 hover:shadow-lift ${
                    on ? "border-teal bg-teal text-white" : "border-line bg-white text-heading"
                  }`}
                >
                  <span className={`grid size-11 place-items-center rounded-2xl transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:scale-110 sm:size-12 ${on ? "bg-white/15 text-sun" : "bg-mint text-teal"}`}>
                    <Icon className="size-5.5" aria-hidden="true" />
                  </span>
                  <span className="text-[13.5px] font-bold leading-tight sm:text-[14.5px]">{tx(x.name, lang)}</span>
                  {x.status === "under_review" && <Clock className={`size-3.5 ${on ? "text-sun" : "text-coral"}`} aria-label={tx(ui.drawer.pending, lang)} />}
                </motion.button>
              </li>
            );
          })}
        </ul>

        <AnimatePresence mode="wait">
          {p && (
            <motion.div
              key={p.id}
              id="plat-panel"
              role="tabpanel"
              initial={{ opacity: 0, rotateY: -12, x: 20 }}
              animate={{ opacity: 1, rotateY: 0, x: 0 }}
              exit={{ opacity: 0, rotateY: 12, x: -20 }}
              transition={{ duration: 0.3 }}
              style={{ transformPerspective: 1000 }}
              className="relative overflow-hidden rounded-[28px] border border-line bg-white p-5 shadow-lift sm:p-6"
            >
              <div aria-hidden="true" className="absolute -right-10 -top-10 size-40 rounded-full bg-mint/70 blur-2xl" />
              <div className="relative flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-[21px] font-bold text-heading">{tx(p.name, lang)}</h3>
                  <p className="text-[13.5px] text-muted">{tx(p.desc, lang)}</p>
                  <p className="text-[12.5px] text-muted">{lang === "bn" ? p.desc.en : p.desc.bn}</p>
                </div>
                <StatusBadge status={shownStatus(p)} />
              </div>

              {!isPublishable(p) ? (
                <div className="relative mt-4">
                  <ReviewNotice>{tx(ui.drawer.pending, lang)}</ReviewNotice>
                </div>
              ) : (
                <div className="relative">
                  <p className="mt-4 flex items-center gap-2 rounded-2xl bg-sun/50 px-3 py-2 text-[13.5px] font-semibold text-teal-dark">
                    <Camera className="size-4.5 shrink-0" aria-hidden="true" />
                    {tx(ui.platforms.evidenceFirst, lang)}
                  </p>
                  <ol className="mt-4 space-y-3">
                    {p.steps.map((s, i) => (
                      <motion.li key={s.en} initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.1 + i * 0.08 }} className="flex items-start gap-3">
                        <span className="grid size-8 shrink-0 place-items-center rounded-full bg-teal text-[14px] font-bold text-white shadow-soft">{(i + 1).toLocaleString(lang === "bn" ? "bn-BD" : "en")}</span>
                        <span className="pt-1 text-[15px] leading-relaxed text-ink">{tx(s, lang)}</span>
                      </motion.li>
                    ))}
                  </ol>
                  <p className="mt-4 flex items-start gap-2 text-[13px] text-muted">
                    <Info className="mt-0.5 size-4 shrink-0 text-teal" aria-hidden="true" />
                    {tx(ui.platforms.noGuarantee, lang)}
                  </p>
                  <div className="mt-4 flex flex-wrap gap-2">
                    <a href={p.source!.url} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-12 items-center gap-2 rounded-full bg-teal px-5 text-[14.5px] font-bold text-white transition hover:-translate-y-0.5 hover:bg-teal-600">
                      <ExternalLink className="size-4.5" aria-hidden="true" />
                      {tx(ui.platforms.help, lang)}
                    </a>
                    <button type="button" onClick={() => onOpen("guide-2sv")} className="inline-flex min-h-12 items-center gap-2 rounded-full border border-teal/40 px-4 text-[14px] font-semibold text-teal hover:bg-sage">
                      <LockKeyhole className="size-4" aria-hidden="true" />
                      {tx(ui.platforms.security, lang)}
                    </button>
                  </div>
                  <button type="button" onClick={() => onOpen(minor ? "takeitdown" : "stopncii")} className="mt-3 flex w-full items-center gap-2 rounded-2xl border border-coral/30 bg-peach px-4 py-3 text-left text-[14px] font-semibold text-teal-dark transition hover:-translate-y-0.5">
                    <ShieldCheck className="size-4.5 shrink-0 text-coral" aria-hidden="true" />
                    {tx(minor ? ui.platforms.intimateMinor : ui.platforms.intimateAdult, lang)}
                  </button>
                  <SourceChips item={p} compact />
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </section>
  );
}
