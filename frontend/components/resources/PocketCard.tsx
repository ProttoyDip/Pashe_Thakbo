"use client";

import { Download, EyeOff, FileDown, Phone, RotateCcw, Repeat2, Smartphone } from "lucide-react";
import { motion, useMotionValue, useSpring } from "motion/react";
import { useRef, useState, type PointerEvent } from "react";
import { useReducedMotionSafe } from "@/hooks/useReducedMotionSafe";
import { ui } from "@/lib/resources/ui";
import type { Bi } from "@/lib/legal/types";
import { printArea, SectionTitle, tx, useLang } from "./shared";
import { digits } from "@/lib/i18n/digits";

export type CardLine = { label: Bi; phone: string };

/** Content for either face — shared by the on-screen card and the local PNG export. */
export type CardData = {
  discreet: boolean;
  brand: string;
  phrase: string;
  lines: { label: string; phone: string }[];
  actionsTitle: string;
  actions: string[];
  legal: string;
  legalPhone?: string;
  reassure: string;
};

function Front({ d, lang }: { d: CardData; lang: string }) {
  return (
    <div className="relative flex size-full flex-col justify-between overflow-hidden rounded-[18px] bg-linear-to-br from-teal to-teal-dark p-[6%] text-white">
      <span aria-hidden="true" className="absolute inset-0 opacity-[0.07] [background-image:radial-gradient(#fff_1px,transparent_1px)] [background-size:6px_6px]" />
      <svg aria-hidden="true" viewBox="0 0 60 60" className="absolute -right-3 -top-3 w-[30%] text-white/10"><path d="M30 5c14 10 20 22 18 38C36 44 24 38 18 26 14 18 20 10 30 5Z" fill="currentColor" /></svg>
      <div className="relative">
        {d.brand && <p className="text-[clamp(11px,3.4cqw,15px)] font-bold tracking-wide text-sun">{d.brand}</p>}
        <p className="text-[clamp(13px,4.6cqw,20px)] font-bold leading-tight">{d.phrase}</p>
      </div>
      <ul className="relative grid grid-cols-2 gap-x-3 gap-y-1">
        {d.lines.map((l) => (
          <li key={l.phone} className="min-w-0">
            <p className="truncate text-[clamp(9px,2.6cqw,12px)] text-mint">{l.label}</p>
            <p className="text-[clamp(14px,5cqw,22px)] font-bold leading-none tracking-tight">{digits(l.phone, lang)}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Back({ d, lang }: { d: CardData; lang: string }) {
  return (
    <div className="relative flex size-full flex-col justify-between overflow-hidden rounded-[18px] bg-cream p-[6%] text-teal-dark">
      <span aria-hidden="true" className="absolute inset-0 opacity-[0.25] [background-image:repeating-linear-gradient(0deg,transparent_0,transparent_9px,#e8f1ec_9px,#e8f1ec_10px)]" />
      <div className="relative">
        <p className="text-[clamp(10px,3cqw,13px)] font-bold text-coral-ink">{d.actionsTitle}</p>
        <ol className="mt-1 space-y-0.5 text-[clamp(10px,3.2cqw,14px)] font-semibold leading-snug">
          {d.actions.map((a, i) => <li key={a}>{digits(i + 1, lang)}. {a}</li>)}
        </ol>
      </div>
      <div className="relative flex items-end justify-between gap-2">
        {d.legalPhone ? (
          <p className="text-[clamp(9px,2.8cqw,12px)] leading-tight">
            {d.legal}
            <b className="block text-[clamp(13px,4.4cqw,19px)] text-teal">{d.legalPhone}</b>
          </p>
        ) : <span />}
        <p className="max-w-[55%] text-right text-[clamp(9px,2.8cqw,12px)] italic leading-tight text-muted">{d.reassure}</p>
      </div>
    </div>
  );
}

export function PocketCard({ lines, discreetLines, legalPhone }: { lines: CardLine[]; discreetLines: CardLine[]; legalPhone?: string }) {
  const lang = useLang();
  const reduce = useReducedMotionSafe();
  const [flipped, setFlipped] = useState(false);
  const [discreet, setDiscreet] = useState(false);
  const [busy, setBusy] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  const printRef = useRef<HTMLDivElement>(null);
  const rx = useMotionValue(0);
  const ry = useMotionValue(0);
  const srx = useSpring(rx, { stiffness: 140, damping: 16 });
  const sry = useSpring(ry, { stiffness: 140, damping: 16 });

  const d: CardData = discreet
    ? {
        discreet: true,
        brand: "",
        phrase: tx(ui.pocket.dNote, lang),
        lines: discreetLines.map((l) => ({ label: tx(l.label, lang), phone: l.phone })),
        actionsTitle: tx(ui.pocket.dNote, lang),
        actions: discreetLines.map((l) => `${tx(l.label, lang)} — ${l.phone}`),
        legal: "",
        reassure: "",
      }
    : {
        discreet: false,
        brand: lang === "bn" ? "পাশে থাকবো" : "Pashe Thakbo",
        phrase: tx(ui.pocket.phrase, lang),
        lines: lines.map((l) => ({ label: tx(l.label, lang), phone: l.phone })),
        actionsTitle: tx(ui.pocket.actions, lang),
        actions: [tx(ui.pocket.a1, lang), tx(ui.pocket.a2, lang), tx(ui.pocket.a3, lang)],
        legal: tx(ui.pocket.legal, lang),
        legalPhone,
        reassure: tx(ui.pocket.reassure, lang),
      };

  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    if (reduce || !wrap.current) return;
    const r = wrap.current.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    ry.set(Math.max(-10, Math.min(10, x * 20)));
    rx.set(Math.max(-10, Math.min(10, -y * 20)));
  };
  const resetTilt = () => {
    rx.set(0);
    ry.set(0);
  };

  const exportPng = async (kind: "wallet" | "wallpaper") => {
    setBusy(true);
    try {
      const { renderCardPng } = await import("./cardExport");
      const font = getComputedStyle(document.body).fontFamily;
      const url = await renderCardPng(d, kind, font);
      const a = document.createElement("a");
      a.href = url;
      a.download = kind === "wallet" ? "card.png" : "wallpaper.png"; // neutral file names
      a.click();
    } finally {
      setBusy(false);
    }
  };

  const btn = "inline-flex min-h-12 items-center gap-2 rounded-full px-4 text-[14px] font-semibold transition hover:-translate-y-0.5";

  return (
    <section id="pocket" aria-labelledby="pocket-title" className="scroll-mt-32 pt-16">
      <SectionTitle id="pocket-title" title={tx(ui.pocket.title, lang)} sub={tx(ui.pocket.sub, lang)} />
      <div className="mt-6 grid items-center gap-8 overflow-hidden rounded-[32px] bg-linear-to-br from-sage via-cream-2 to-peach p-5 sm:p-8 lg:grid-cols-[1.1fr_1fr]">
        {/* the card */}
        {reduce ? (
          <div className="mx-auto grid w-full max-w-sm gap-4">
            <div role="group" className="aspect-[85.6/54] [container-type:inline-size]" aria-label={tx(ui.pocket.front, lang)}><Front d={d} lang={lang} /></div>
            <div role="group" className="aspect-[85.6/54] [container-type:inline-size]" aria-label={tx(ui.pocket.back, lang)}><Back d={d} lang={lang} /></div>
          </div>
        ) : (
          <div ref={wrap} onPointerMove={onMove} onPointerLeave={resetTilt} className="mx-auto w-full max-w-md py-4" style={{ perspective: 1100 }}>
            <motion.div style={{ rotateX: srx, rotateY: sry, transformStyle: "preserve-3d" }}>
              <motion.button
                type="button"
                onClick={() => setFlipped((f) => !f)}
                aria-pressed={flipped}
                animate={{ rotateY: flipped ? 180 : 0 }}
                transition={{ type: "spring", stiffness: 120, damping: 16 }}
                className="relative block aspect-[85.6/54] w-full cursor-pointer rounded-[18px] text-left shadow-[0_30px_50px_-20px_rgb(22_75_73/0.55)] [container-type:inline-size] focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-coral"
                style={{ transformStyle: "preserve-3d" }}
              >
                <span className="sr-only">{`${tx(ui.pocket.flip, lang)} — ${tx(flipped ? ui.pocket.back : ui.pocket.front, lang)}: `}</span>
                <span className="absolute inset-0 backface-hidden" aria-hidden={flipped}><Front d={d} lang={lang} /></span>
                <span className="absolute inset-0 rotate-y-180 backface-hidden" aria-hidden={!flipped}><Back d={d} lang={lang} /></span>
              </motion.button>
            </motion.div>
            <div aria-hidden="true" className="mx-auto mt-5 h-3 w-3/4 rounded-[50%] bg-teal-dark/15 blur-md" />
          </div>
        )}

        {/* controls */}
        <div className="space-y-4">
          {!reduce && (
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => setFlipped((f) => !f)} className={`${btn} bg-teal text-white hover:bg-teal-600`}>
                <Repeat2 className="size-4.5" aria-hidden="true" />
                {tx(ui.pocket.flip, lang)}
              </button>
              <button type="button" onClick={() => { setFlipped(false); resetTilt(); }} className={`${btn} border border-line bg-white text-teal`}>
                <RotateCcw className="size-4" aria-hidden="true" />
                {tx(ui.pocket.reset, lang)}
              </button>
            </div>
          )}
          <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-line bg-white p-4 shadow-soft">
            <span className="relative mt-0.5 inline-flex">
              <input type="checkbox" checked={discreet} onChange={(e) => setDiscreet(e.target.checked)} className="peer sr-only" />
              <span className="h-7 w-12 rounded-full bg-line transition-colors peer-checked:bg-teal peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-coral" />
              <span className="absolute left-1 top-1 size-5 rounded-full bg-white shadow transition-transform peer-checked:translate-x-5" />
            </span>
            <span>
              <span className="flex items-center gap-1.5 text-[15px] font-bold text-heading">
                <EyeOff className="size-4.5 text-teal" aria-hidden="true" />
                {tx(ui.pocket.discreet, lang)}
              </span>
              <span className="text-[13.5px] text-muted">{tx(ui.pocket.discreetHint, lang)}</span>
            </span>
          </label>
          <div className="grid gap-2 sm:grid-cols-3 lg:grid-cols-1 xl:grid-cols-3">
            <button type="button" disabled={busy} onClick={() => exportPng("wallet")} className={`${btn} justify-center border border-line bg-white text-teal disabled:opacity-60`}>
              <Download className="size-4.5" aria-hidden="true" />
              {tx(ui.pocket.wallet, lang)}
            </button>
            <button type="button" disabled={busy} onClick={() => exportPng("wallpaper")} className={`${btn} justify-center border border-line bg-white text-teal disabled:opacity-60`}>
              <Smartphone className="size-4.5" aria-hidden="true" />
              {tx(ui.pocket.wallpaper, lang)}
            </button>
            <button type="button" onClick={() => printArea(printRef.current)} className={`${btn} justify-center border border-line bg-white text-teal`}>
              <FileDown className="size-4.5" aria-hidden="true" />
              {tx(ui.pocket.pdf, lang)}
            </button>
          </div>
          <p className="flex items-center gap-1.5 text-[12.5px] text-muted">
            <Phone className="size-3.5 text-teal" aria-hidden="true" />
            {tx(ui.pocket.local, lang)}
          </p>
        </div>
      </div>

      {/* print-ready, true-size card (85.6 × 54 mm) — only visible when printing */}
      <div ref={printRef} className="hidden print:flex print:flex-col print:gap-[6mm] print:p-[10mm]" aria-hidden="true">
        <div className="h-[54mm] w-[85.6mm] [container-type:inline-size] [print-color-adjust:exact]"><Front d={d} lang={lang} /></div>
        <div className="h-[54mm] w-[85.6mm] [container-type:inline-size] [print-color-adjust:exact]"><Back d={d} lang={lang} /></div>
      </div>
    </section>
  );
}
