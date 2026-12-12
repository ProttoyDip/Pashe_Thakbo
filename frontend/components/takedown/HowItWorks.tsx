"use client";

import { AnimatePresence, motion, useInView } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { SourceChips } from "@/components/legal/shared";
import { tx, useLang } from "@/components/resources/shared";
import { useReducedMotionSafe } from "@/hooks/useReducedMotionSafe";
import { how } from "@/lib/takedown/content";
import { Title, useTakedownData } from "./shared";

const ease = [0.22, 1, 0.36, 1] as const;

/** A calm, abstract fingerprint glyph (concentric arcs) — never an image of content. */
function Print({ tone = "var(--color-teal)" }: { tone?: string }) {
  return (
    <g fill="none" stroke={tone} strokeWidth="3" strokeLinecap="round">
      <circle r="30" fill="white" stroke="var(--color-line)" strokeWidth="2" />
      <path d="M-14 10 A16 16 0 1 1 14 10" />
      <path d="M-9 14 A11 11 0 1 1 9 14" />
      <path d="M-4 16 A6 6 0 1 1 4 12" />
      <path d="M-20 4 A21 21 0 0 1 18 -10" />
    </g>
  );
}

function Scene({ i }: { i: number }) {
  const reduce = useReducedMotionSafe();
  const t = { duration: reduce ? 0 : 0.6, ease };
  const show = (on: boolean) => ({ opacity: on ? 1 : 0 });
  const printX = i === 0 ? 175 : 235;
  return (
    <svg viewBox="0 0 400 220" className="h-auto w-full" role="img" aria-label={`${i + 1}/4`}>
      {/* soft ground */}
      <ellipse cx="200" cy="200" rx="185" ry="14" fill="var(--color-sage)" />
      {/* phone: a calm landscape with a lock — never content, never a scary screen */}
      <g>
        <rect x="30" y="26" width="92" height="166" rx="18" fill="white" stroke="var(--color-teal-dark)" strokeWidth="3" />
        <rect x="41" y="44" width="70" height="112" rx="8" fill="var(--color-mint)" />
        <circle cx="92" cy="70" r="9" fill="var(--color-sun)" />
        <path d="M41 140 L62 112 L78 128 L92 116 L111 138 L111 156 L41 156 Z" fill="var(--color-teal)" opacity="0.55" />
        <circle cx="76" cy="174" r="9" fill="var(--color-teal)" />
        <rect x="72" y="171" width="8" height="7" rx="1.5" fill="white" />
        <path d="M73.5 171 v-2.5 a2.5 2.5 0 0 1 5 0 v2.5" stroke="white" strokeWidth="1.6" fill="none" />
      </g>
      {/* scene 1: fingerprint made next to the phone */}
      <motion.path d="M122 110 C 140 110, 150 110, 160 110" stroke="var(--color-coral)" strokeWidth="2.5" strokeDasharray="5 5" fill="none" initial={false} animate={show(i === 0)} transition={t} />
      {/* scene 2: only the code travels */}
      <motion.path d="M122 110 C 160 80, 190 80, 205 100" stroke="var(--color-coral)" strokeWidth="2.5" strokeDasharray="5 5" fill="none" initial={false} animate={show(i === 1)} transition={t} />
      <motion.g initial={false} animate={{ x: printX, y: 110 }} transition={t}>
        <Print />
      </motion.g>
      <motion.g initial={false} animate={show(i >= 1)} transition={t}>
        <rect x="197" y="148" width="76" height="22" rx="11" fill="var(--color-teal-dark)" />
        <text x="235" y="163" textAnchor="middle" fontSize="11" fontFamily="ui-monospace, monospace" fill="white">a3f9·71c2…</text>
      </motion.g>
      {/* scenes 3–4: partner platforms compare */}
      {[48, 100, 152].map((y, k) => (
        <motion.g key={y} initial={false} animate={{ opacity: i >= 2 ? (i === 3 && k !== 1 ? 0.45 : 1) : 0, x: i >= 2 ? 0 : 16 }} transition={{ ...t, delay: reduce ? 0 : k * 0.08 }}>
          <path d={`M266 110 C 290 110, 300 ${y + 16}, 318 ${y + 16}`} stroke="var(--color-teal)" strokeWidth="2" strokeDasharray="4 5" fill="none" />
          <rect x="318" y={y} width="54" height="34" rx="10" fill="white" stroke={i === 3 && k === 1 ? "var(--color-teal)" : "var(--color-line)"} strokeWidth="2.5" />
          <circle cx="333" cy={y + 17} r="6" fill={k === 0 ? "var(--color-coral)" : k === 1 ? "var(--color-teal)" : "var(--color-sun)"} />
          <rect x="344" y={y + 11} width="20" height="4" rx="2" fill="var(--color-line)" />
          <rect x="344" y={y + 19} width="14" height="4" rx="2" fill="var(--color-line)" />
        </motion.g>
      ))}
      <motion.g initial={false} animate={{ opacity: i === 3 ? 1 : 0, scale: i === 3 ? 1 : 0.6 }} transition={t} style={{ transformOrigin: "372px 100px" }}>
        <circle cx="372" cy="100" r="11" fill="var(--color-teal)" />
        <path d="M366.5 100.5 l3.8 3.8 l7 -7.5" stroke="white" strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      </motion.g>
    </svg>
  );
}

/** A colour theme per scene, all from the brand tokens. */
const themes = [
  { bg: "from-mint via-cream to-sage", chip: "bg-mint text-teal", bar: "bg-teal", ring: "border-teal/20" },
  { bg: "from-peach via-cream to-sun/40", chip: "bg-peach text-coral", bar: "bg-coral", ring: "border-coral/30" },
  { bg: "from-sun/50 via-cream to-mint", chip: "bg-sun/70 text-teal-dark", bar: "bg-teal-dark", ring: "border-sun" },
  { bg: "from-sage via-mint to-peach/60", chip: "bg-teal text-white", bar: "bg-teal", ring: "border-teal/30" },
];
const STEP_MS = 3800;

/** Four-scene explainer that plays by itself while on screen; pauses on hover/focus; still for reduced motion. */
export function HowItWorks() {
  const lang = useLang();
  const reduce = useReducedMotionSafe();
  const { byId } = useTakedownData();
  const box = useRef<HTMLDivElement>(null);
  const inView = useInView(box, { amount: 0.4 });
  const [i, setI] = useState(0);
  const [hold, setHold] = useState(false);
  const running = inView && !hold && !reduce;

  useEffect(() => {
    if (!running) return;
    const id = window.setTimeout(() => setI((v) => (v + 1) % how.scenes.length), STEP_MS);
    return () => clearTimeout(id);
  }, [running, i]);

  const scene = how.scenes[i];
  const th = themes[i];
  const sources = ["stopncii", "takeitdown"].map(byId).filter((r) => !!r);

  return (
    <section aria-labelledby="how-title" className="bg-cream-2 py-6 sm:py-8">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <Title id="how-title" eyebrow={tx(how.eyebrow, lang)} title={tx(how.title, lang)} />
        <div
          ref={box}
          onMouseEnter={() => setHold(true)}
          onMouseLeave={() => setHold(false)}
          onFocus={() => setHold(true)}
          onBlur={() => setHold(false)}
          className={`mt-4 grid items-center gap-5 rounded-3xl border bg-white p-4 shadow-soft transition-colors duration-700 sm:p-5 lg:grid-cols-[1.15fr_1fr] ${th.ring}`}
        >
          <div className={`mx-auto w-full max-w-[17rem] rounded-2xl bg-linear-to-br p-1.5 sm:max-w-md sm:p-2 transition-colors duration-700 ${th.bg}`}>
            <Scene i={i} />
          </div>
          <div>
            <div className="flex gap-1.5" role="group" aria-label={tx(how.title, lang)}>
              {how.scenes.map((s, k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setI(k)}
                  aria-current={k === i ? "step" : undefined}
                  aria-label={`${k + 1}. ${tx(s.title, lang)}`}
                  className="group flex h-11 flex-1 items-center"
                >
                  {/* 44px tap target around a 10px bar */}
                  <span className="relative block h-2.5 w-full overflow-hidden rounded-full bg-line group-hover:bg-teal/30">
                  {k < i && <span className={`absolute inset-0 opacity-40 ${themes[k].bar}`} />}
                  {k === i && (
                    <motion.span
                      key={`${i}-${running}`}
                      className={`absolute inset-y-0 left-0 ${th.bar}`}
                      initial={{ width: running ? "0%" : "100%" }}
                      animate={{ width: "100%" }}
                      transition={{ duration: running ? STEP_MS / 1000 : 0, ease: "linear" }}
                    />
                  )}
                  </span>
                </button>
              ))}
            </div>
            <AnimatePresence mode="wait" initial={false}>
              <motion.div key={i} initial={reduce ? false : { opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={reduce ? { opacity: 0 } : { opacity: 0, y: -8 }} transition={{ duration: 0.35 }} aria-live="polite" className="mt-3 sm:mt-4 sm:min-h-28">
                <span className={`inline-block rounded-full px-2.5 py-0.5 text-[12.5px] font-bold ${th.chip}`}>
                  {lang === "bn" ? `ধাপ ${(i + 1).toLocaleString("bn-BD")} / ৪` : `Step ${i + 1} of 4`}
                </span>
                <h3 className="mt-2 text-[clamp(1.15rem,2.1vw,1.4rem)] font-bold leading-snug text-heading">{tx(scene.title, lang)}</h3>
                <p className="mt-1.5 text-[14.5px] leading-relaxed text-ink/85">{tx(scene.body, lang)}</p>
              </motion.div>
            </AnimatePresence>
            <div className="mt-4 border-t border-line pt-3">
              <p className="text-[12px] font-semibold text-muted">{tx(how.sourceNote, lang)}</p>
              <div className="flex flex-wrap gap-x-3">
                {sources.map((r) => (
                  <SourceChips key={r.id} item={r} compact />
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
