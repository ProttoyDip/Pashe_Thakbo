"use client";

import { ArrowRight, Info, Languages, ListChecks, LockKeyhole, Send, UserRound, type LucideIcon } from "lucide-react";
import { AnimatePresence, useInView } from "motion/react";
import { motion } from "@/lib/reveal";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { HeartOutline, Leaf, Sparkle } from "@/components/animations/Decor";
import { useReducedMotionSafe } from "@/hooks/useReducedMotionSafe";
import { routes } from "@/lib/routes";

const ease = [0.22, 1, 0.36, 1] as const;
const view = { once: true, margin: "0px 0px -60px 0px" } as const;
const featureIcons: LucideIcon[] = [Languages, ListChecks, UserRound];

/** Timeline of one conversation (ms after it starts). */
const STEPS = [0, 700, 1700, 2500, 3500, 4300]; // user msg, typing, bot1, typing, bot2, chips
const HOLD = 3200; // pause on the finished conversation before switching language

function TypingDots({ label }: { label: string }) {
  return (
    <motion.div
      className="flex w-fit items-center gap-2 rounded-2xl rounded-bl-md bg-white px-3.5 py-2.5 shadow-[0_1px_2px_rgb(0_0_0/0.06)]"
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, transition: { duration: 0.15 } }}
    >
      <span className="sr-only">{label}</span>
      {[0, 1, 2].map((i) => (
        <motion.span
          key={i}
          aria-hidden="true"
          className="size-1.5 rounded-full bg-teal/60"
          animate={{ y: [0, -4, 0], opacity: [0.5, 1, 0.5] }}
          transition={{ duration: 0.8, repeat: Infinity, delay: i * 0.15 }}
        />
      ))}
    </motion.div>
  );
}

const bubble = {
  initial: { opacity: 0, y: 14, scale: 0.96 },
  animate: { opacity: 1, y: 0, scale: 1 },
  transition: { duration: 0.4, ease },
};

export function BondhuShowcase() {
  const t = useTranslations("bondhuIntro");
  const reduce = useReducedMotionSafe();
  const phoneRef = useRef<HTMLDivElement>(null);
  const visible = useInView(phoneRef, { margin: "0px 0px -100px 0px" });

  const langs = t.raw("langs") as string[];
  const userMsgs = t.raw("userMsgs") as string[];
  const features = t.raw("features") as { title: string; body: string }[];

  const [lang, setLang] = useState(1); // start on Banglish
  const [step, setStep] = useState(reduce ? 5 : 0);

  // play the conversation, hold, then move to the next language
  useEffect(() => {
    if (reduce) return;
    if (!visible) return;
    const timers = STEPS.map((ms, i) => setTimeout(() => setStep(i), ms));
    timers.push(
      setTimeout(() => {
        setStep(-1);
        setLang((l) => (l + 1) % langs.length);
      }, STEPS[STEPS.length - 1] + HOLD),
    );
    return () => timers.forEach(clearTimeout);
  }, [lang, visible, reduce, langs.length]);

  const shown = reduce ? 5 : step;

  return (
    <section aria-labelledby="bondhu-title" className="relative mx-auto max-w-384 px-4 pt-12 sm:px-6 lg:px-10 lg:pt-16 xl:px-18">
      <div className="relative overflow-hidden rounded-4xl border border-[#dce6df] bg-[radial-gradient(120%_90%_at_85%_20%,#dcece5_0%,#f2f5ef_35%,#f8f7ef_70%)] px-5 py-10 shadow-soft sm:px-10 lg:px-14 lg:py-14">
        <span aria-hidden="true" className="absolute -bottom-24 -left-24 size-80 rounded-full bg-sun/40 blur-3xl" />
        <Leaf className="absolute left-[4%] top-8 w-6 text-teal/35 animate-sway" />
        <Sparkle className="absolute right-[42%] top-10 hidden w-4 text-coral/80 animate-float lg:block" />

        <div className="relative grid items-center gap-12 lg:grid-cols-[1.05fr_1fr] lg:gap-10">
          {/* ——— text ——— */}
          <div>
            <motion.p
              className="inline-flex items-center gap-2 rounded-full border border-[#dce6df] bg-white/80 py-1 pl-1 pr-3 text-[13.5px] font-semibold text-teal"
              initial={{ opacity: 0, y: 10 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={view}
              transition={{ duration: 0.6, ease }}
            >
              <span className="grid size-6 place-items-center rounded-full bg-teal-dark" aria-hidden="true">
                <span className="flex gap-0.5">
                  <span className="h-2 w-1.5 rounded-full bg-white" />
                  <span className="h-2 w-1.5 rounded-full bg-white" />
                </span>
              </span>
              {t("eyebrow")}
            </motion.p>

            <h2 id="bondhu-title" className="mt-4 font-bangla font-bold leading-[1.2] text-heading">
              <motion.span
                className="block text-[clamp(1.9rem,3.6vw,2.7rem)]"
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={view}
                transition={{ duration: 0.7, ease }}
              >
                {t("titleA")}
              </motion.span>
              <motion.span
                className="mt-1 inline-block -rotate-1 rounded-2xl bg-teal px-4 pb-1.5 pt-1 font-hand text-[clamp(1.9rem,3.6vw,2.7rem)] font-normal text-sun shadow-[0_14px_28px_-16px_rgb(23_111_101/0.9)]"
                initial={{ opacity: 0, scale: 0.85, rotate: -6 }}
                whileInView={{ opacity: 1, scale: 1, rotate: -1 }}
                viewport={view}
                transition={{ type: "spring", stiffness: 200, damping: 15, delay: 0.25 }}
              >
                {t("titleB")}
              </motion.span>
            </h2>

            <p className="mt-5 max-w-xl text-[16.5px] leading-[1.85] text-ink/85">{t("p1")}</p>

            {/* features */}
            <ul className="mt-6 space-y-3">
              {features.map((f, i) => {
                const Icon = featureIcons[i % featureIcons.length];
                return (
                  <motion.li
                    key={f.title}
                    className="group flex items-start gap-3.5 rounded-2xl border border-transparent p-2 transition-colors hover:border-[#dce6df] hover:bg-white/70"
                    initial={{ opacity: 0, x: -16 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    viewport={view}
                    transition={{ duration: 0.55, delay: 0.15 + i * 0.12, ease }}
                  >
                    <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-white text-teal shadow-soft transition-transform duration-500 group-hover:-rotate-6 group-hover:scale-110">
                      <Icon className="size-5" strokeWidth={2} aria-hidden="true" />
                    </span>
                    <span>
                      <span className="block text-[16px] font-bold text-heading">{f.title}</span>
                      <span className="block text-[14.5px] leading-relaxed text-muted">{f.body}</span>
                    </span>
                  </motion.li>
                );
              })}
            </ul>

            <p className="mt-5 flex max-w-xl items-start gap-2.5 rounded-2xl border border-[#f7e5ae] bg-[#fcede5] px-4 py-3 text-[14.5px] leading-relaxed text-[#244b49]">
              <Info className="mt-0.5 size-4.5 shrink-0" aria-hidden="true" />
              {t("p2")}
            </p>

            <Link
              href={routes.assistant}
              className="group mt-7 inline-flex min-h-12 items-center gap-2.5 rounded-full bg-teal py-1.5 pl-1.5 pr-6 text-[15.5px] font-semibold text-white shadow-[0_12px_26px_-12px_rgb(23_111_101/0.8)] transition-all duration-300 hover:-translate-y-0.5 hover:bg-teal-600"
            >
              <span className="grid size-9 place-items-center rounded-full bg-white/15 transition-transform duration-500 group-hover:rotate-[-20deg]">
                <Send className="size-4" aria-hidden="true" />
              </span>
              {t("cta")}
              <ArrowRight className="size-4.5 transition-transform group-hover:translate-x-1" aria-hidden="true" />
            </Link>
          </div>

          {/* ——— live phone ——— */}
          <div ref={phoneRef} className="relative mx-auto w-full max-w-[340px]">
            {/* language chips */}
            <div className="mb-4 flex items-center justify-center gap-1.5" aria-hidden="true">
              <span className="mr-1 text-[12px] font-medium text-muted">{t("nowShowing")}:</span>
              {langs.map((l, i) => (
                <span key={l} className="relative rounded-full px-3 py-1 text-[12.5px] font-semibold">
                  {i === lang && (
                    <motion.span layoutId="lang-pill" className="absolute inset-0 rounded-full bg-teal shadow-soft" transition={{ type: "spring", stiffness: 380, damping: 30 }} />
                  )}
                  <span className={`relative transition-colors duration-300 ${i === lang ? "text-white" : "text-teal"}`}>{l}</span>
                </span>
              ))}
            </div>

            {/* floating badges */}
            <motion.span
              className="absolute -left-24 top-[42%] z-10 hidden items-center gap-1.5 rounded-full border border-line bg-white px-3 py-1.5 text-[12.5px] font-semibold text-heading shadow-lift sm:inline-flex"
              initial={{ opacity: 0, x: -20 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={view}
              transition={{ duration: 0.6, delay: 0.5, ease }}
            >
              <LockKeyhole className="size-3.5 text-coral" aria-hidden="true" />
              {t("badgeSaved")}
            </motion.span>
            <motion.span
              className="absolute -right-20 bottom-28 z-10 hidden items-center gap-1.5 rounded-full border border-line bg-white px-3 py-1.5 text-[12.5px] font-semibold text-heading shadow-lift sm:inline-flex"
              initial={{ opacity: 0, x: 20 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={view}
              transition={{ duration: 0.6, delay: 0.7, ease }}
            >
              <UserRound className="size-3.5 text-teal" aria-hidden="true" />
              {t("badgeLogin")}
            </motion.span>
            <HeartOutline className="absolute -right-3 top-16 z-10 w-7 text-coral animate-float" />

            <motion.figure
              className="relative rounded-[38px] border-[7px] border-teal-dark bg-cream shadow-[0_40px_70px_-30px_rgb(22_75_73/0.6)]"
              initial={{ opacity: 0, y: 30, rotate: 3 }}
              whileInView={{ opacity: 1, y: 0, rotate: 0 }}
              viewport={view}
              transition={{ duration: 0.8, ease }}
            >
              <span aria-hidden="true" className="absolute left-1/2 top-1.5 z-10 h-4 w-20 -translate-x-1/2 rounded-full bg-teal-dark" />
              <figcaption className="flex items-center gap-3 rounded-t-[31px] border-b border-line bg-white px-4 pb-3 pt-7">
                <span className="relative grid size-10 place-items-center rounded-full bg-teal-dark" aria-hidden="true">
                  <span className="flex gap-1">
                    <span className="h-3 w-2 rounded-full bg-white" />
                    <span className="h-3 w-2 rounded-full bg-white" />
                  </span>
                  <span className="absolute -bottom-0.5 -right-0.5 size-3 rounded-full border-2 border-white bg-teal" />
                </span>
                <span className="leading-tight">
                  <span className="block text-[15px] font-bold text-heading">বন্ধু · Bondhu</span>
                  <span className="text-[12.5px] text-muted">{t("online")}</span>
                </span>
              </figcaption>

              <div className="flex h-[340px] flex-col gap-2.5 overflow-hidden px-3.5 py-4" aria-live="off">
                <p className="text-center text-[10.5px] font-semibold uppercase tracking-wide text-muted">{t("example")}</p>
                <AnimatePresence mode="popLayout">
                  {shown >= 0 && (
                    <motion.p
                      key={`u-${lang}`}
                      {...bubble}
                      exit={{ opacity: 0, y: -10 }}
                      className="ml-auto max-w-[86%] rounded-2xl rounded-br-md bg-teal px-3.5 py-2.5 text-[13.5px] leading-snug text-white"
                    >
                      {userMsgs[lang]}
                    </motion.p>
                  )}
                  {shown === 1 && <TypingDots key={`t1-${lang}`} label={t("typing")} />}
                  {shown >= 2 && (
                    <motion.p key={`b1-${lang}`} {...bubble} exit={{ opacity: 0 }} className="max-w-[88%] rounded-2xl rounded-bl-md bg-white px-3.5 py-2.5 text-[13.5px] leading-snug text-ink shadow-[0_1px_2px_rgb(0_0_0/0.06)]">
                      {t("bot1")}
                    </motion.p>
                  )}
                  {shown === 3 && <TypingDots key={`t2-${lang}`} label={t("typing")} />}
                  {shown >= 4 && (
                    <motion.p key={`b2-${lang}`} {...bubble} exit={{ opacity: 0 }} className="max-w-[88%] rounded-2xl rounded-bl-md bg-white px-3.5 py-2.5 text-[13.5px] leading-snug text-ink shadow-[0_1px_2px_rgb(0_0_0/0.06)]">
                      {t("bot2")}
                    </motion.p>
                  )}
                  {shown >= 5 && (
                    <motion.div key={`c-${lang}`} {...bubble} exit={{ opacity: 0 }} className="flex flex-wrap gap-2 pt-0.5" aria-hidden="true">
                      <span className="rounded-full border border-teal/40 bg-white px-3 py-1.5 text-[12.5px] font-semibold text-teal">{t("chip1")}</span>
                      <span className="rounded-full border border-line bg-white px-3 py-1.5 text-[12.5px] text-muted">{t("chip2")}</span>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* fake input bar (decorative) */}
              <div className="flex items-center gap-2 rounded-b-[31px] border-t border-line bg-white px-3 py-2.5" aria-hidden="true">
                <span className="flex-1 rounded-full bg-cream px-3.5 py-2 text-[12.5px] text-muted">{t("inputHint")}</span>
                <span className="grid size-8 place-items-center rounded-full bg-teal text-white">
                  <Send className="size-3.5" />
                </span>
              </div>
            </motion.figure>
          </div>
        </div>
      </div>
    </section>
  );
}
