"use client";

import { ArrowRight, Lightbulb, ShieldCheck } from "lucide-react";
import { motion } from "motion/react";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { openChat } from "@/lib/chat/conversation";
import { routes } from "@/lib/routes";
import { AnimatedHeading, RotatingWords } from "@/components/animations/AnimatedText";
import { HeroArt } from "./HeroArt";

export function Hero() {
  const t = useTranslations("hero");
  const locale = useLocale();
  const ease = [0.22, 1, 0.36, 1] as const;
  const rise = (delay: number) =>
    ({
      initial: { opacity: 0, y: 22 },
      animate: { opacity: 1, y: 0 },
      transition: { duration: 0.75, delay, ease },
    });

  return (
    <section
      aria-labelledby="hero-title"
      className="relative overflow-hidden border-b border-line/70 bg-[linear-gradient(180deg,#f8f7ef_0%,#f8f7ef_70%,#f2f5ef_100%)]"
    >
      <div className="relative z-10 mx-auto max-w-[1536px] px-4 pb-4 pt-10 sm:px-6 sm:pt-14 lg:px-10 xl:flex xl:min-h-[clamp(400px,25vw,520px)] xl:items-center xl:py-12 xl:px-[72px]">
        <div className="xl:w-[44%] xl:pr-4">
          <motion.p
            {...rise(0)}
            className="mb-5 inline-flex max-w-full flex-wrap items-center gap-x-2 gap-y-1.5 rounded-full border border-line bg-white/80 py-1 pl-3 pr-1 text-[13px] sm:gap-x-2.5 sm:py-1.5 sm:pl-3.5 sm:pr-1.5 sm:text-[14.5px] font-medium text-ink shadow-[0_6px_18px_-12px_rgb(23_63_60/0.35)] backdrop-blur"
          >
            <span className="relative flex size-2.5 shrink-0" aria-hidden="true">
              <span className="absolute inset-0 animate-ping rounded-full bg-coral/60 [animation-duration:2s]" />
              <span className="relative size-2.5 rounded-full bg-coral" />
            </span>
            <span className="whitespace-nowrap">{t("rotateLead")}</span>
            <RotatingWords
              words={t.raw("rotate") as string[]}
              className="rounded-full bg-teal px-3 py-1 text-[12.5px] font-semibold sm:px-3.5 sm:text-[14px] leading-snug text-white shadow-[inset_0_-2px_0_rgb(0_0_0/0.12)]"
            />
          </motion.p>
          <AnimatedHeading
            as="h1"
            id="hero-title"
            immediate
            delay={0.1}
            text={t("title")}
            className="font-bangla text-[clamp(2.75rem,6.6vw,4.6rem)] font-bold leading-[1.15] tracking-[-0.01em] text-heading"
          />
          <motion.p
            {...rise(0.15)}
            className="mt-4 max-w-[34rem] text-[clamp(1.05rem,1.45vw,1.3rem)] leading-[1.75] text-ink/90"
          >
            {t("body")}
          </motion.p>
          <motion.div {...rise(0.25)} className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:gap-4">
            <Link
              href={routes.assistant}
              onClick={(e) => {
                if (openChat()) e.preventDefault(); // the panel opened over this page
              }}
              className="group relative inline-flex min-h-14 items-center justify-center gap-3 overflow-hidden rounded-2xl bg-teal px-7 text-[17px] font-semibold text-white shadow-[0_10px_24px_-12px_rgb(23_111_101/0.7)] transition-all duration-300 hover:-translate-y-0.5 hover:bg-teal-600 hover:shadow-[0_18px_32px_-14px_rgb(23_111_101/0.75)] active:translate-y-0"
            >
              <span
                aria-hidden="true"
                className="absolute inset-y-0 -left-1/2 w-1/3 -skew-x-12 bg-white/15 transition-transform duration-700 group-hover:translate-x-[420%]"
              />
              <ShieldCheck className="size-5 shrink-0" aria-hidden="true" />
              {t("primary")}
              <ArrowRight className="size-5 shrink-0 transition-transform group-hover:translate-x-1" aria-hidden="true" />
            </Link>
            <Link
              href="#steps"
              className="group inline-flex min-h-14 items-center justify-center gap-3 rounded-2xl border-[1.5px] border-teal/70 bg-white/60 px-7 text-[17px] font-semibold text-teal transition-all duration-300 hover:-translate-y-0.5 hover:border-teal hover:bg-white hover:shadow-soft active:translate-y-0"
            >
              <Lightbulb className="size-5 shrink-0 transition-transform group-hover:-rotate-12" aria-hidden="true" />
              {t("secondary")}
            </Link>
          </motion.div>
        </div>
      </div>

      {/* Illustration: below the text on small screens, bleeding off the right edge on large ones. */}
      <div className="relative -mt-2 md:ml-auto md:w-[88%] xl:absolute xl:inset-y-0 xl:right-0 xl:mt-0 xl:flex xl:w-[57%] xl:items-end">
        <HeroArt alt={t("illustrationAlt")} notes={[t("note1"), t("note2"), t("note3")]} lang={locale} />
      </div>
    </section>
  );
}
