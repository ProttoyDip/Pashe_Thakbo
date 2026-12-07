"use client";

import { Heart } from "lucide-react";
import { motion } from "motion/react";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { HeartOutline, Leaf, Sparkle } from "@/components/animations/Decor";
import { Polaroid } from "@/components/media/Polaroid";

const ease = [0.22, 1, 0.36, 1] as const;
const view = { once: true, margin: "0px 0px -60px 0px" } as const;

/** A highlighter stroke that sweeps across the text when it scrolls into view. */
function Highlight({ children }: { children: ReactNode }) {
  return (
    <motion.mark
      className="rounded-sm bg-transparent bg-[linear-gradient(transparent_55%,#f7e5ae_55%,#f7e5ae_92%,transparent_92%)] bg-no-repeat px-0.5 font-bold text-heading [box-decoration-break:clone]"
      initial={{ backgroundSize: "0% 100%" }}
      whileInView={{ backgroundSize: "100% 100%" }}
      viewport={view}
      transition={{ duration: 0.9, delay: 0.6, ease }}
    >
      {children}
    </motion.mark>
  );
}

/** Hand-drawn ellipse that sketches itself around a word. */
function Circled({ children }: { children: ReactNode }) {
  return (
    <span className="relative inline-block px-[0.18em]">
      <span className="relative z-10 text-teal">{children}</span>
      <svg viewBox="0 0 120 70" preserveAspectRatio="none" className="absolute inset-x-[-0.1em] inset-y-[-0.05em] h-[110%] w-[115%] text-coral" aria-hidden="true">
        <motion.path
          d="M62 6C30 4 6 16 6 35s26 31 56 30 52-14 52-31S92 6 58 8C44 9 34 12 26 17"
          fill="none"
          stroke="currentColor"
          strokeWidth="3.2"
          strokeLinecap="round"
          initial={{ pathLength: 0 }}
          whileInView={{ pathLength: 1 }}
          viewport={view}
          transition={{ duration: 1.1, delay: 0.5, ease }}
        />
      </svg>
    </span>
  );
}

/** A check mark that draws itself. */
function DrawnCheck({ delay }: { delay: number }) {
  return (
    <svg viewBox="0 0 28 28" className="size-7 shrink-0" aria-hidden="true">
      <rect x="2.5" y="2.5" width="23" height="23" rx="7" fill="#e8f1ec" stroke="#dce6df" />
      <motion.path
        d="M8 14.5l4.2 4.2L20.5 9"
        fill="none"
        stroke="#176f65"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={{ pathLength: 0 }}
        whileInView={{ pathLength: 1 }}
        viewport={view}
        transition={{ duration: 0.5, delay, ease }}
      />
    </svg>
  );
}

const stickyTones = [
  { bg: "#f7e5ae", rot: -4 },
  { bg: "#fcede5", rot: 3 },
  { bg: "#dcece5", rot: -2 },
  { bg: "#f7e5ae", rot: 5 },
];

export function BeliefSection() {
  const t = useTranslations("belief");
  const feelings = t.raw("feelings") as string[];
  const promises = t.raw("promises") as { title: string; body: string }[];
  const post = t("titlePost");

  return (
    <section aria-labelledby="belief-title" className="relative mx-auto max-w-384 px-4 pt-12 sm:px-6 lg:px-10 lg:pt-16 xl:px-18">
      {/* ——— title: the "not" gets circled ——— */}
      <div className="text-center">
        <motion.p
          className="inline-flex items-center gap-2 font-hand text-[1.35rem] text-teal"
          initial={{ opacity: 0, y: 10 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={view}
          transition={{ duration: 0.6, ease }}
        >
          <Sparkle className="w-4 text-coral" />
          {t("eyebrow")}
          <Sparkle className="w-4 text-coral" />
        </motion.p>
        <motion.h2
          id="belief-title"
          className="mt-1 font-bangla text-[clamp(2.2rem,5vw,3.6rem)] font-bold leading-[1.3] tracking-[-0.01em] text-heading"
          initial={{ opacity: 0, y: 20, filter: "blur(6px)" }}
          whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }}
          viewport={view}
          transition={{ duration: 0.8, ease }}
        >
          {t("titlePre")} <Circled>{t("titleMark")}</Circled>
          {post ? ` ${post}` : null}
        </motion.h2>
      </div>

      <div className="mt-10 grid items-start gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:gap-14">
        {/* ——— the picture as a taped polaroid + sticky-note feelings ——— */}
        <div className="relative mx-auto w-full max-w-100 lg:sticky lg:top-32">
          <Leaf className="absolute -left-3 top-6 w-6 text-teal/35 animate-sway" />
          <motion.div
            initial={{ opacity: 0, rotate: 0, y: 30 }}
            whileInView={{ opacity: 1, rotate: -3, y: 0 }}
            whileHover={{ rotate: 0, scale: 1.03 }}
            viewport={view}
            transition={{ type: "spring", stiffness: 110, damping: 16 }}
          >
            <Polaroid scene="banyanBench" tape="bg-[#fcede5]/85" sizes="(min-width: 1024px) 400px, 85vw" />
          </motion.div>

          <p className="mt-8 text-center font-hand text-[1.3rem] text-teal-dark">{t("feelingsTitle")}</p>
          <ul className="mt-3 flex flex-wrap justify-center gap-3" aria-label={feelings.join(", ")}>
            {feelings.map((f, i) => {
              const tone = stickyTones[i % stickyTones.length];
              return (
                <motion.li
                  key={f}
                  className="relative grid min-h-17 min-w-21 place-items-center px-3 pb-2 pt-3 font-hand text-[1.25rem] leading-tight text-heading shadow-[0_10px_18px_-10px_rgb(23_63_60/0.45)]"
                  style={{ background: tone.bg }}
                  initial={{ opacity: 0, scale: 0.5, rotate: 0 }}
                  whileInView={{ opacity: 1, scale: 1, rotate: tone.rot }}
                  whileHover={{ rotate: 0, y: -4, scale: 1.06 }}
                  viewport={view}
                  transition={{ type: "spring", stiffness: 320, damping: 16, delay: 0.2 + i * 0.12 }}
                >
                  <span aria-hidden="true" className="absolute -top-1.5 left-1/2 size-3 -translate-x-1/2 rounded-full bg-coral shadow-[0_2px_3px_rgb(0_0_0/0.25)]" />
                  {f}
                </motion.li>
              );
            })}
          </ul>
          <p className="mt-3 text-center text-[15px] font-semibold text-teal">{t("feelingsNote")}</p>
        </div>

        {/* ——— the letter ——— */}
        <div>
          <motion.article
            className="relative overflow-hidden rounded-[18px] border border-[#dce6df] bg-[#ffffff] shadow-[0_30px_60px_-34px_rgb(23_63_60/0.45),0_2px_6px_rgb(23_63_60/0.06)]"
            initial={{ opacity: 0, y: 30, rotate: 1.5 }}
            whileInView={{ opacity: 1, y: 0, rotate: 0.6 }}
            viewport={view}
            transition={{ duration: 0.8, ease }}
          >
            {/* ruled lines + red margin */}
            <span
              aria-hidden="true"
              className="absolute inset-0 bg-[repeating-linear-gradient(180deg,transparent_0,transparent_33px,#e8f1ec_33px,#e8f1ec_34px)] bg-position-[0_22px]"
            />
            <span aria-hidden="true" className="absolute inset-y-0 left-10 w-px bg-coral/40 sm:left-14" />
            <span aria-hidden="true" className="absolute inset-y-0 left-11 w-px bg-coral/25 sm:left-15" />
            <HeartOutline className="absolute right-5 top-5 w-6 text-coral/60 animate-float" />

            <div className="relative py-7 pl-14 pr-6 sm:py-9 sm:pl-20 sm:pr-10">
              <p className="font-hand text-[1.9rem] leading-none text-teal">{t("salutation")}</p>
              <p className="mt-5 text-[clamp(1.05rem,1.35vw,1.18rem)] leading-8.5 text-ink">
                {t.rich("quote", { mark: (chunks) => <Highlight>{chunks}</Highlight> })}
              </p>
              <p className="mt-8.5 text-[16px] leading-8.5 text-muted">{t("quoteNote")}</p>
              <p className="mt-8.5 text-[16px] leading-8.5 text-ink/90">
                {t.rich("p2rest", { b: (chunks) => <strong className="font-semibold text-teal">{chunks}</strong> })}
              </p>
              <motion.p
                className="mt-6 flex items-center justify-end gap-2 font-hand text-[1.6rem] text-teal"
                initial={{ opacity: 0, x: 20 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={view}
                transition={{ duration: 0.7, delay: 0.9, ease }}
              >
                {t("signature")}
                <Heart className="size-5 fill-coral text-coral animate-heartbeat" aria-hidden="true" />
              </motion.p>
            </div>
          </motion.article>

          {/* ——— promises as a hand-ticked checklist ——— */}
          <div className="mt-8 rounded-[18px] border border-dashed border-teal/30 bg-white/50 p-5 sm:p-6">
            <p className="font-hand text-[1.35rem] text-teal-dark">{t("promisesTitle")}</p>
            <ul className="mt-3 grid auto-rows-fr gap-3 sm:grid-cols-3">
              {promises.map((p, i) => (
                <motion.li
                  key={p.title}
                  className="flex h-full items-start gap-3 rounded-xl bg-white/80 p-3 shadow-[0_1px_2px_rgb(0_0_0/0.04)]"
                  initial={{ opacity: 0, y: 12 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={view}
                  transition={{ duration: 0.5, delay: 0.2 + i * 0.15, ease }}
                >
                  <DrawnCheck delay={0.5 + i * 0.2} />
                  <span>
                    <span className="block text-[15px] font-bold leading-snug text-heading">{p.title}</span>
                    <span className="mt-0.5 block text-[13.5px] leading-snug text-muted">{p.body}</span>
                  </span>
                </motion.li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
