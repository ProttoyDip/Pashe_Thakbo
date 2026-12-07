"use client";

import { ArrowRight, ChevronLeft, ChevronRight, Clock, Footprints, Globe, ListOrdered, NotebookPen, Search } from "lucide-react";
import { motion } from "motion/react";
import { useCallback, useState } from "react";
import { Sheet } from "@/components/chat/Overlays";
import { SourceChips } from "@/components/legal/shared";
import { resIcons, tx, useLang } from "@/components/resources/shared";
import { useReducedMotionSafe } from "@/hooks/useReducedMotionSafe";
import { placeLabels, platformUi, stepText } from "@/lib/takedown/content";
import { smoothScrollTo } from "@/lib/smoothScroll";
import type { Platform } from "@/lib/resources/types";
import { platformReady, Title, useTakedownData } from "./shared";

function PlatformPanel({ p }: { p: Platform }) {
  const lang = useLang();
  const reduce = useReducedMotionSafe();
  const [practice, setPractice] = useState(false);
  const [at, setAt] = useState(0);
  const ready = platformReady(p);
  const n = (k: number) => k.toLocaleString(lang === "bn" ? "bn-BD" : "en");

  if (!ready) return null;
  return (
    <div>
      <p className="text-[14.5px] leading-relaxed text-ink/85">{tx(p.desc, lang)}</p>
      <div className="mt-4 inline-flex rounded-full border border-line bg-white p-1" role="group">
        <button type="button" aria-pressed={!practice} onClick={() => setPractice(false)} className={`inline-flex min-h-10 items-center gap-1.5 rounded-full px-3 text-[13px] font-semibold ${!practice ? "bg-teal text-white" : "text-teal"}`}>
          <ListOrdered className="size-4" aria-hidden="true" />
          {tx(platformUi.all, lang)}
        </button>
        <button type="button" aria-pressed={practice} onClick={() => { setPractice(true); setAt(0); }} className={`inline-flex min-h-10 items-center gap-1.5 rounded-full px-3 text-[13px] font-semibold ${practice ? "bg-teal text-white" : "text-teal"}`}>
          <Footprints className="size-4" aria-hidden="true" />
          {tx(platformUi.practice, lang)}
        </button>
      </div>

      <ol className="mt-4 space-y-2">
        {p.steps.map((s, i) => {
          const active = practice && i === at;
          const dim = practice && i !== at;
          return (
            <motion.li
              key={i}
              animate={{ opacity: dim ? 0.4 : 1, scale: active && !reduce ? 1.02 : 1 }}
              transition={{ duration: reduce ? 0 : 0.25 }}
              aria-current={active ? "step" : undefined}
              className={`flex gap-3 rounded-2xl border p-3 text-[14.5px] leading-snug ${active ? "border-teal bg-mint text-teal-dark shadow-soft" : "border-line bg-white text-ink"}`}
            >
              <span className={`grid size-7 shrink-0 place-items-center rounded-full text-[12.5px] font-bold ${active ? "bg-teal text-white" : "bg-sage text-teal"}`}>{n(i + 1)}</span>
              <span className="pt-0.5">{tx(s, lang)}</span>
            </motion.li>
          );
        })}
      </ol>

      {practice && (
        <div className="mt-3 flex items-center justify-between gap-2" aria-live="polite">
          <button type="button" onClick={() => setAt((v) => Math.max(0, v - 1))} disabled={at === 0} className="inline-flex min-h-11 items-center gap-1 rounded-full border border-line bg-white px-3 text-[13px] font-semibold text-teal disabled:opacity-40">
            <ChevronLeft className="size-4" aria-hidden="true" />
            {tx(platformUi.back, lang)}
          </button>
          <span className="text-[13px] font-semibold text-muted">
            {lang === "bn" ? `${n(p.steps.length)} ${tx(platformUi.of, lang)} ${n(at + 1)}` : `${at + 1} ${tx(platformUi.of, lang)} ${p.steps.length}`}
          </span>
          <button type="button" onClick={() => setAt((v) => Math.min(p.steps.length - 1, v + 1))} disabled={at === p.steps.length - 1} className="inline-flex min-h-11 items-center gap-1 rounded-full bg-teal px-3 text-[13px] font-bold text-white disabled:opacity-40">
            {tx(platformUi.next, lang)}
            <ChevronRight className="size-4" aria-hidden="true" />
          </button>
        </div>
      )}

      <SourceChips item={p} compact />

    </div>
  );
}

/** Platform grid; each opens a panel with the library steps, source and checked date. */
export function PlatformGuides() {
  const lang = useLang();
  const reduce = useReducedMotionSafe();
  const { platforms } = useTakedownData();
  const [open, setOpen] = useState<Platform | null>(null);
  const [other, setOther] = useState<"google" | "website" | null>(null);
  const close = useCallback(() => setOpen(null), []);
  const closeOther = useCallback(() => setOther(null), []);
  // two general (non-platform) routes; team guidance only, no platform-specific claims
  const extras = [
    { id: "google" as const, Icon: Search, desc: lang === "bn" ? "সার্চে লিংক দেখা গেলে কী করবেন" : "If a link shows up in search", tone: "bg-peach text-coral" },
    { id: "website" as const, Icon: Globe, desc: lang === "bn" ? "ব্লগ, ফোরাম বা অন্য সাইটে থাকলে" : "On a blog, forum or other site", tone: "bg-mint text-teal" },
  ];

  return (
    <section aria-labelledby="platforms-title" className="mx-auto max-w-6xl px-4 py-6 sm:py-8 sm:px-6">
      <Title id="platforms-title" eyebrow={tx(platformUi.eyebrow, lang)} title={tx(platformUi.title, lang)} sub={tx(platformUi.sub, lang)} />
      <ul className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5">
        {platforms.map((p, i) => {
          const Icon = resIcons[p.icon] ?? Globe;
          const ready = platformReady(p);
          return (
            <motion.li key={p.id} initial={reduce ? false : { opacity: 0, y: 14 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.35, delay: Math.min(i, 8) * 0.04 }}>
              <button
                type="button"
                onClick={() => setOpen(p)}
                className="group flex h-full w-full flex-col items-start gap-1.5 rounded-2xl border border-line bg-white p-3 text-left shadow-soft transition hover:-translate-y-1 hover:border-teal/40 hover:shadow-lift"
              >
                <span className={`grid size-9 place-items-center rounded-xl transition group-hover:bg-teal group-hover:text-white ${["bg-mint text-teal", "bg-peach text-coral", "bg-sun/60 text-teal-dark"][i % 3]}`}>
                  <Icon className="size-5" aria-hidden="true" />
                </span>
                <span className="text-[14.5px] font-bold text-heading">{tx(p.name, lang)}</span>
                <span className="line-clamp-2 text-[12px] leading-snug text-muted sm:text-[12.5px]">{tx(p.desc, lang)}</span>
                <span className={`mt-auto inline-flex items-center gap-1 pt-1 text-[12.5px] font-bold ${ready ? "text-teal" : "text-muted"}`}>
                  {ready ? (
                    <>
                      {tx(platformUi.open, lang)}
                      <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                    </>
                  ) : (
                    <>
                      <Clock className="size-3.5" aria-hidden="true" />
                      {tx(platformUi.pending, lang)}
                    </>
                  )}
                </span>
              </button>
            </motion.li>
          );
        })}
        {extras.map((x, k) => (
          <motion.li key={x.id} initial={reduce ? false : { opacity: 0, y: 14 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.35, delay: (platforms.length + k) * 0.04 }}>
            <button
              type="button"
              onClick={() => setOther(x.id)}
              className="group flex h-full w-full flex-col items-start gap-1.5 rounded-2xl border border-dashed border-teal/30 bg-linear-to-br from-white to-cream-2 p-3 text-left shadow-soft transition hover:-translate-y-1 hover:border-teal/50 hover:shadow-lift"
            >
              <span className={`grid size-9 place-items-center rounded-xl transition group-hover:bg-teal group-hover:text-white ${x.tone}`}>
                <x.Icon className="size-5" aria-hidden="true" />
              </span>
              <span className="text-[14.5px] font-bold text-heading">{tx(placeLabels[x.id], lang)}</span>
              <span className="line-clamp-2 text-[12.5px] leading-snug text-muted">{x.desc}</span>
              <span className="mt-auto inline-flex items-center gap-1 pt-1 text-[12.5px] font-bold text-teal">
                {tx(platformUi.open, lang)}
                <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
              </span>
            </button>
          </motion.li>
        ))}
      </ul>
      <Sheet open={!!other} onClose={closeOther} title={other ? tx(placeLabels[other], lang) : ""}>
        {other && (
          <div>
            <p className="rounded-2xl bg-mint px-4 py-3 text-[14.5px] leading-relaxed text-teal-dark">{tx(other === "google" ? stepText.pending.googleBody : stepText.pending.body, lang)}</p>
            <button
              type="button"
              onClick={() => {
                setOther(null);
                setTimeout(() => smoothScrollTo("#tracker-title"), 320);
              }}
              className="mt-4 inline-flex min-h-11 items-center gap-1.5 rounded-full bg-teal px-4 text-[13.5px] font-bold text-white hover:bg-teal-600"
            >
              <NotebookPen className="size-4" aria-hidden="true" />
              {lang === "bn" ? "হিসাবে লিংক লিখে রাখুন" : "Note the link in the tracker"}
            </button>
          </div>
        )}
      </Sheet>
      <Sheet open={!!open} onClose={close} title={open ? tx(open.name, lang) : ""} wide>
        {open && <PlatformPanel key={open.id} p={open} />}
      </Sheet>
    </section>
  );
}
