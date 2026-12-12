"use client";

import { Check, CircleX, FileText, Scale, ShieldCheck, type LucideIcon } from "lucide-react";
import { AnimatePresence, useInView } from "motion/react";
import { motion } from "@/lib/reveal";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { AnimatedHeading } from "@/components/animations/AnimatedText";
import { useReducedMotionSafe } from "@/hooks/useReducedMotionSafe";
import { routes } from "@/lib/routes";

const steps: { key: "s1" | "s2" | "s3" | "s4"; href: string; Icon: LucideIcon }[] = [
  { key: "s1", href: routes.help, Icon: ShieldCheck },
  { key: "s2", href: routes.evidence, Icon: FileText },
  { key: "s3", href: routes.takedown, Icon: CircleX },
  { key: "s4", href: routes.legal, Icon: Scale },
];

const STEP_MS = 2800;
const ease = [0.22, 1, 0.36, 1] as const;
const spring = { type: "spring", stiffness: 260, damping: 26 } as const;

/**
 * Self-playing step timeline: it walks through the four steps while visible, the progress
 * line fills to the current step, finished steps turn into checks, and a soft highlight
 * glides behind the current one. Hover/focus picks a step and pauses the loop. Still under
 * reduced motion.
 */
export function StepsSection({ className = "" }: { className?: string }) {
  const t = useTranslations("steps");
  const reduce = useReducedMotionSafe();
  const ref = useRef<HTMLOListElement>(null);
  const visible = useInView(ref, { margin: "0px 0px -80px 0px" });
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (reduce || paused || !visible) return;
    const id = setInterval(() => setActive((a) => (a + 1) % steps.length), STEP_MS);
    return () => clearInterval(id);
  }, [reduce, paused, visible]);

  const progress = active / (steps.length - 1);
  const pick = (i: number) => {
    setActive(i);
    setPaused(true);
  };

  return (
    <section
      id="steps"
      aria-labelledby="steps-title"
      className={`relative overflow-hidden rounded-[22px] border border-[#dce6df] bg-[linear-gradient(160deg,#f2f5ef_0%,#e8f1ec_100%)] p-6 shadow-soft sm:p-8 ${className}`}
    >
      {/* soft moving glow in the background */}
      <motion.span
        aria-hidden="true"
        className="pointer-events-none absolute -top-20 size-56 rounded-full bg-sun/40 blur-3xl"
        animate={{ left: `${8 + progress * 62}%` }}
        transition={{ duration: 1.2, ease }}
      />

      <AnimatedHeading
        as="h2"
        id="steps-title"
        className="relative font-bangla text-[1.45rem] font-bold leading-snug text-heading sm:text-[1.6rem]"
        text={t("title")}
      />
      <p className="relative mt-1 max-w-2xl text-[15.5px] text-ink/80">{t("subtitle")}</p>

      <ol
        ref={ref}
        className="relative mt-8 grid gap-4 md:mt-9 md:grid-cols-4 md:gap-3"
        onMouseLeave={() => setPaused(false)}
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node)) setPaused(false);
        }}
      >
        {/* connecting line: horizontal on md+, vertical on mobile */}
        <div aria-hidden="true" className="absolute left-[12.5%] right-[12.5%] top-[28.5px] z-1 hidden h-0.75 rounded-full bg-[#dce6df] md:block">
          <motion.div
            className="relative h-full origin-left rounded-full bg-[linear-gradient(90deg,#176f65,#64736e)]"
            initial={{ scaleX: 0 }}
            animate={{ scaleX: visible || reduce ? progress : 0 }}
            transition={{ duration: 0.9, ease }}
          />
        </div>
        <div aria-hidden="true" className="absolute bottom-10 left-[28.5px] top-10 z-1 w-0.75 rounded-full bg-[#dce6df] md:hidden">
          <motion.div
            className="h-full w-full origin-top rounded-full bg-[linear-gradient(180deg,#176f65,#64736e)]"
            initial={{ scaleY: 0 }}
            animate={{ scaleY: visible || reduce ? progress : 0 }}
            transition={{ duration: 0.9, ease }}
          />
        </div>

        {steps.map(({ key, href, Icon }, i) => {
          const done = i < active;
          const current = i === active;
          return (
            <motion.li
              key={key}
              aria-current={current ? "step" : undefined}
              onMouseEnter={() => pick(i)}
              onFocus={() => pick(i)}
              className="relative flex gap-4 rounded-2xl p-3 md:flex-col md:items-center md:gap-0 md:text-center"
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6, delay: 0.15 + i * 0.12, ease }}
            >
              {/* gliding highlight behind the current step */}
              {current && (
                <motion.span
                  layoutId="step-highlight"
                  aria-hidden="true"
                  className="absolute inset-0 rounded-2xl border border-white bg-white/75 shadow-[0_10px_24px_-14px_rgb(23_63_60/0.45)]"
                  transition={spring}
                />
              )}

              {/* step circle */}
              <span className="relative z-10 grid size-9 shrink-0 place-items-center">
                {current && !reduce && (
                  <span aria-hidden="true" className="absolute -inset-1 animate-ping rounded-full bg-teal/25 [animation-duration:1.8s]" />
                )}
                <motion.span
                  animate={{ scale: current ? 1.15 : 1 }}
                  transition={spring}
                  className={`relative grid size-9 place-items-center rounded-full text-[13px] font-semibold transition-colors duration-500 ${
                    done
                      ? "bg-teal text-white shadow-[0_6px_14px_-6px_rgb(23_111_101/0.8)]"
                      : current
                        ? "border-2 border-teal bg-white text-teal shadow-[0_6px_16px_-6px_rgb(23_111_101/0.55)]"
                        : "border-2 border-[#dce6df] bg-white text-muted"
                  }`}
                >
                  <AnimatePresence mode="wait" initial={false}>
                    <motion.span
                      key={done ? "done" : current ? "icon" : "num"}
                      initial={{ scale: 0.4, rotate: -45, opacity: 0 }}
                      animate={{ scale: 1, rotate: 0, opacity: 1 }}
                      exit={{ scale: 0.4, rotate: 45, opacity: 0 }}
                      transition={{ duration: 0.25 }}
                      className="grid place-items-center"
                      aria-hidden="true"
                    >
                      {done ? (
                        <Check className="size-4.5" strokeWidth={3} />
                      ) : current ? (
                        <Icon className="size-4.25" strokeWidth={2.2} />
                      ) : (
                        t(`${key}.n`)
                      )}
                    </motion.span>
                  </AnimatePresence>
                </motion.span>
              </span>

              {/* text */}
              <div className="relative min-w-0 pt-0.5 md:pt-3">
                <span className="text-[13px] font-semibold text-teal md:block">
                  <span className="sr-only">{t("stepLabel", { n: t(`${key}.n`) })}</span>
                  <span aria-hidden="true">{t(`${key}.n`)}</span>
                </span>
                <h3 className="font-bangla text-[16px] font-bold leading-snug">
                  <Link
                    href={href}
                    className={`tap relative inline-block transition-colors duration-300 ${current ? "text-teal" : "text-heading hover:text-teal"}`}
                  >
                    {t(`${key}.title`)}
                    <motion.span
                      aria-hidden="true"
                      className="absolute -bottom-0.5 left-0 h-0.5 w-full origin-left rounded-full bg-coral"
                      initial={false}
                      animate={{ scaleX: current ? 1 : 0 }}
                      transition={{ duration: 0.5, ease }}
                    />
                  </Link>
                </h3>
                <motion.p
                  animate={{ opacity: current || done ? 1 : 0.65 }}
                  transition={{ duration: 0.4 }}
                  className="mt-1 text-[14px] leading-relaxed text-muted md:mx-auto md:max-w-52"
                >
                  {t(`${key}.body`)}
                </motion.p>
              </div>
            </motion.li>
          );
        })}
      </ol>
    </section>
  );
}
