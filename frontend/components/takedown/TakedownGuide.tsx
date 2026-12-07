"use client";

import { ArrowDown, ArrowRight, EyeOff, FileSearch, Heart, Lock, ShieldCheck, Sparkles, Trash2, UserRoundX } from "lucide-react";
import { motion } from "motion/react";
import Link from "next/link";
import { RevealWords } from "@/components/resources/Scenes";
import { tx, useLang } from "@/components/resources/shared";
import { useReducedMotionSafe } from "@/hooks/useReducedMotionSafe";
import type { Platform, Resource } from "@/lib/resources/types";
import { evidenceNudge, hero, reassure } from "@/lib/takedown/content";
import { routes } from "@/lib/routes";
import { smoothScrollTo } from "@/lib/smoothScroll";
import { Closing, Faq, HelpAndCare, Myths, NotRemoved } from "./Bottom";
import { HarmTabs } from "./HarmTabs";
import { HowItWorks } from "./HowItWorks";
import { Planner } from "./Planner";
import { PlatformGuides } from "./PlatformGuides";
import { photos, Polaroid, TakedownData } from "./shared";
import { Tracker } from "./Tracker";

const ease = [0.22, 1, 0.36, 1] as const;
const chipIcons = [Trash2, EyeOff, UserRoundX];
const reassureIcons = [Heart, EyeOff, Sparkles];

function Hero() {
  const lang = useLang();
  const reduce = useReducedMotionSafe();
  const rise = (d: number) => ({ initial: reduce ? false : { opacity: 0, y: 16 }, animate: { opacity: 1, y: 0 }, transition: { duration: reduce ? 0 : 0.5, delay: reduce ? 0 : d, ease } });
  const drop = (d: number, r: number) => ({ initial: reduce ? false : { opacity: 0, y: -40, rotate: r * 3 }, animate: { opacity: 1, y: 0, rotate: 0 }, transition: reduce ? { duration: 0 } : { delay: d, type: "spring" as const, stiffness: 160, damping: 14 } });

  return (
    <section aria-labelledby="td-title" className="relative isolate overflow-hidden">
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-linear-to-b from-cream-2 via-cream to-cream" />
      <div aria-hidden="true" className="absolute -right-32 -top-32 -z-10 size-104 rounded-full bg-mint/60 blur-3xl" />
      <div aria-hidden="true" className="absolute -bottom-32 -left-24 -z-10 size-88 rounded-full bg-peach/70 blur-3xl" />
      <div className="mx-auto grid max-w-6xl items-center gap-4 px-4 sm:gap-8 pb-4 pt-4 sm:px-6 sm:pb-6 sm:pt-6 lg:grid-cols-[1.1fr_1fr] lg:pt-8">
        <div className="min-w-0">
          <motion.p {...rise(0)} className="flex w-fit items-center gap-2 rounded-full bg-mint px-3 py-1 text-[13.5px] font-semibold text-teal">
            <ShieldCheck className="size-4" aria-hidden="true" />
            {tx(hero.eyebrow, lang)}
          </motion.p>
          <h1 id="td-title" className="mt-3 text-[clamp(1.5rem,3.8vw,2.6rem)] font-bold leading-[1.15] text-heading">
            <RevealWords text={tx(hero.title, lang)} delay={0.08} />
          </h1>
          <motion.p {...rise(0.25)} className="mt-2 max-w-xl text-[14.5px] leading-relaxed text-muted sm:mt-3 sm:text-[16px]">
            {tx(hero.lead, lang)}
          </motion.p>
          <motion.ul {...rise(0.35)} className="mt-3 flex flex-wrap gap-1.5 sm:mt-4 sm:gap-2" aria-label={lang === "bn" ? "গোপনীয়তা" : "Privacy"}>
            {hero.chips.map((c, i) => {
              const Icon = chipIcons[i];
              return (
                <li key={i} className="inline-flex items-center gap-1.5 rounded-full border border-teal/20 bg-white px-2.5 py-0.5 text-[12px] sm:px-3 sm:py-1 sm:text-[13px] font-semibold text-teal-dark shadow-soft">
                  <Icon className="size-3.5 text-teal" aria-hidden="true" />
                  {tx(c, lang)}
                </li>
              );
            })}
          </motion.ul>
          <motion.div {...rise(0.45)} className="mt-4 flex flex-wrap gap-2 sm:mt-6 sm:gap-3">
            <a href="#plan-title" onClick={(e) => { e.preventDefault(); smoothScrollTo("#plan-title"); }} className="group relative inline-flex min-h-11 items-center gap-2 overflow-hidden rounded-full bg-teal px-5 text-[14px] sm:min-h-12 sm:px-6 sm:text-[15.5px] font-bold text-white shadow-[0_12px_26px_-12px_rgb(23_111_101/0.8)] transition hover:-translate-y-0.5 hover:bg-teal-600">
              <span aria-hidden="true" className="absolute inset-y-0 -left-1/2 w-1/3 -skew-x-12 bg-white/25 transition-transform duration-700 group-hover:translate-x-[420%]" />
              {tx(hero.start, lang)}
              <ArrowDown className="size-4" aria-hidden="true" />
            </a>
            <a href="#how-title" onClick={(e) => { e.preventDefault(); smoothScrollTo("#how-title"); }} className="inline-flex min-h-11 items-center gap-2 rounded-full border border-teal/30 bg-white px-5 text-[14px] sm:min-h-12 sm:px-6 sm:text-[15.5px] font-bold text-teal transition hover:-translate-y-0.5 hover:bg-mint">
              {tx(hero.how, lang)}
            </a>
          </motion.div>
        </div>

        {/* the visitor's polaroids (decorative) */}
        <div aria-hidden="true" className="relative mx-auto h-[17rem] w-full max-w-[16rem] sm:h-[30rem] sm:max-w-sm">
          <motion.div {...drop(0.15, 1)} className="absolute left-[20%] top-0 w-[58%]">
            <Polaroid src={photos.laptop} cap={tx(hero.polaroids[0], lang)} tilt={3} priority sizes="(min-width:640px) 240px, 60vw" />
          </motion.div>
          <motion.div {...drop(0.45, -1)} className="absolute bottom-0 left-0 w-[42%]">
            <Polaroid src={photos.friends} cap={tx(hero.polaroids[1], lang)} tilt={-8} sizes="(min-width:640px) 170px, 44vw" />
          </motion.div>
          <motion.div {...drop(0.65, 1)} className="absolute bottom-2 right-0 w-[40%]">
            <Polaroid src={photos.tea} cap={lang === "bn" ? "নিজের গতিতে" : "At your own pace"} tilt={7} sizes="(min-width:640px) 160px, 40vw" />
          </motion.div>
          <motion.span {...drop(0.85, 0)} className="absolute right-1 top-4 flex items-center gap-1.5 rounded-full bg-teal px-3 py-1.5 text-[12.5px] font-bold text-white shadow-lift">
            <Lock className="size-3.5" />
            {tx(hero.chips[0], lang)}
          </motion.span>
        </div>
      </div>
    </section>
  );
}

function Reassurance() {
  const lang = useLang();
  const reduce = useReducedMotionSafe();
  return (
    <section aria-label={lang === "bn" ? "আশ্বাস" : "Reassurance"} className="mx-auto max-w-6xl px-4 sm:px-6">
      <ul className="grid gap-2 sm:grid-cols-3 sm:gap-3">
        {reassure.map((r, i) => {
          const Icon = reassureIcons[i];
          return (
            <motion.li key={i} initial={reduce ? false : { opacity: 0, y: 14 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.4, delay: i * 0.1, ease }} className="flex items-start gap-2.5 rounded-2xl border border-line bg-white p-2.5 shadow-soft sm:gap-3 sm:p-3.5 transition hover:-translate-y-0.5 hover:shadow-lift">
              <span className={`grid size-9 shrink-0 place-items-center rounded-xl ${["bg-peach text-coral", "bg-mint text-teal", "bg-sun/60 text-teal-dark"][i]}`}>
                <Icon className="size-5" aria-hidden="true" />
              </span>
              <span>
                <span className="block text-[14.5px] font-bold text-heading">{tx(r.title, lang)}</span>
                <span className="block text-[12.5px] leading-snug text-muted sm:text-[13.5px]">{tx(r.body, lang)}</span>
              </span>
            </motion.li>
          );
        })}
      </ul>
    </section>
  );
}

function EvidenceNudge() {
  const lang = useLang();
  return (
    <section aria-labelledby="nudge-title" className="mx-auto max-w-6xl px-4 pt-5 sm:px-6">
      <div className="flex flex-col gap-3 rounded-3xl border border-teal/20 bg-linear-to-r from-mint via-sage to-peach/60 p-4 sm:flex-row sm:items-center">
        <span className="hidden size-12 shrink-0 place-items-center rounded-2xl bg-white text-teal shadow-soft sm:grid">
          <FileSearch className="size-6" aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <h2 id="nudge-title" className="text-[17px] font-bold text-heading">{tx(evidenceNudge.title, lang)}</h2>
          <p className="mt-1 text-[13.5px] leading-relaxed text-teal-dark sm:text-[14.5px]">{tx(evidenceNudge.body, lang)}</p>
          <p data-still="true" className="mt-2 rounded-xl bg-white/80 px-3 py-1.5 text-[13.5px] font-semibold text-teal-dark">{tx(evidenceNudge.minor, lang)}</p>
        </div>
        <Link href={routes.evidence} className="inline-flex min-h-11 shrink-0 items-center gap-2 self-start rounded-full bg-teal px-5 text-[13.5px] sm:min-h-12 sm:text-[14.5px] font-bold text-white hover:bg-teal-600 sm:self-center">
          {tx(evidenceNudge.cta, lang)}
          <ArrowRight className="size-4" aria-hidden="true" />
        </Link>
      </div>
    </section>
  );
}

/** Takedown guide page. Library facts come in as props; everything the visitor enters stays in memory. */
export function TakedownGuide({ resources, platforms }: { resources: Resource[]; platforms: Platform[] }) {
  return (
    <TakedownData resources={resources} platforms={platforms}>
      <div className="pb-4">
        <Hero />
        <Reassurance />
        <EvidenceNudge />
        <Planner />
        <HowItWorks />
        <PlatformGuides />
        <HarmTabs />
        <Tracker />
        <Myths />
        <NotRemoved />
        <HelpAndCare />
        <Faq />
        <Closing />
      </div>
    </TakedownData>
  );
}
