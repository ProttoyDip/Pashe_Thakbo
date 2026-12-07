"use client";

import { ArrowRight, BookOpen } from "lucide-react";
import { motion } from "motion/react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Leaf } from "@/components/animations/Decor";
import { startHref, useHelpPath } from "@/lib/helpPath";
import { EmergencyStrip } from "./EmergencyStrip";
import { PathSwitch } from "./PathSwitch";
import { PrivacyPromises } from "./PrivacyPromises";
import { RiverJourney } from "./RiverJourney";

// The fictional-example dialog is only downloaded when someone opens it.
const ExampleDialog = dynamic(() => import("./ExampleDialog"), { ssr: false });

const ease = [0.22, 1, 0.36, 1] as const;

/**
 * "How to get help" — the River Route. Five steps from the first message to real help,
 * for the survivor or for someone who cares about her. Uses only the brand tokens.
 */
export function HowToGetHelp({ as = "h2" }: { as?: "h1" | "h2" }) {
  const t = useTranslations("howTo");
  const [path, setPath] = useHelpPath();
  const [exampleOpen, setExampleOpen] = useState(false);
  const Heading = as;

  return (
    <section id="how-to-get-help" aria-labelledby="how-title" className="relative mx-auto max-w-384 px-3 pt-5 sm:px-6 sm:pt-10 lg:px-10 lg:pt-12 xl:px-18">
      <div className="relative overflow-hidden rounded-3xl border border-line bg-[linear-gradient(180deg,#f2f5ef_0%,#e8f1ec_55%,#dcece5_100%)] px-3.5 pb-8 pt-6 shadow-soft sm:rounded-4xl sm:px-8 sm:pb-12 sm:pt-10 lg:px-12 lg:pb-14 lg:pt-12">
        {/* sun glow, leaves and water waves along the bottom */}
        <span aria-hidden="true" className="absolute -left-20 -top-24 size-72 rounded-full bg-sun/60 blur-3xl" />
        <span aria-hidden="true" className="absolute -right-24 top-1/3 size-72 rounded-full bg-peach/80 blur-3xl" />
        <Leaf className="absolute right-[5%] top-8 w-6 text-teal/35 animate-sway" />
        <Leaf className="absolute left-[3%] top-1/2 w-5 text-teal/30 animate-sway [animation-delay:-4s]" />
        <svg aria-hidden="true" viewBox="0 0 1440 120" preserveAspectRatio="none" className="pointer-events-none absolute inset-x-0 bottom-0 h-24 w-full">
          <path d="M0 70C180 40 360 40 540 64S900 100 1080 74 1320 36 1440 56V120H0Z" fill="#ffffff" fillOpacity=".45" />
          <path d="M0 92C200 70 400 76 600 92S1000 112 1200 94 1380 80 1440 86V120H0Z" fill="#ffffff" fillOpacity=".7" />
        </svg>

        {/* header: text left, selector right on desktop */}
        <div className="flex flex-col gap-4 sm:gap-6 lg:flex-row lg:items-end lg:justify-between">
          <motion.div initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.6, ease }}>
            <p className="flex w-fit items-center gap-2 rounded-full bg-mint px-3 py-1 text-[13.5px] font-semibold text-teal">
              <span className="size-1.5 rounded-full bg-coral" aria-hidden="true" />
              {t("eyebrow")}
            </p>
            <Heading id="how-title" className="relative mt-3 inline-block pb-2 text-[clamp(1.55rem,3.4vw,2.5rem)] font-bold leading-tight text-heading">
              {t("title")}
              {/* a little river drawn under the title */}
              <svg viewBox="0 0 300 14" preserveAspectRatio="none" className="absolute -bottom-1 left-0 h-3 w-full text-teal" aria-hidden="true">
                <motion.path
                  d="M3 8C30 2 55 13 82 7S135 2 160 8 215 13 240 7 285 3 297 7"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="3"
                  strokeLinecap="round"
                  initial={{ pathLength: 0 }}
                  whileInView={{ pathLength: 1 }}
                  viewport={{ once: true }}
                  transition={{ duration: 1, delay: 0.3, ease }}
                />
              </svg>
            </Heading>
            <p className="mt-2 max-w-xl text-[14px] leading-relaxed text-ink/85 sm:text-[16px]">{t("desc")}</p>
          </motion.div>
          <PathSwitch value={path} onChange={setPath} className="lg:shrink-0" />
        </div>

        {/* the river route */}
        <div className="mt-6 sm:mt-10 lg:mr-8">
          <RiverJourney path={path} />
        </div>

        {/* privacy promises */}
        <div className="mt-6 sm:mt-10">
          <PrivacyPromises />
        </div>

        {/* actions */}
        <div className="mt-5 flex flex-col items-center gap-2 sm:mt-8 sm:flex-row sm:justify-center sm:gap-3">
          <Link
            href={startHref(path)}
            className="group inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-full bg-teal px-6 text-[14.5px] sm:min-h-12 sm:w-auto sm:text-[15.5px] font-semibold text-white shadow-[0_12px_26px_-12px_rgb(23_111_101/0.8)] transition-all duration-300 hover:-translate-y-0.5 hover:bg-teal-600 sm:w-auto"
          >
            {t("ctaStart")}
            <ArrowRight className="size-4.5 transition-transform group-hover:translate-x-1" aria-hidden="true" />
          </Link>
          <button
            type="button"
            onClick={() => setExampleOpen(true)}
            aria-haspopup="dialog"
            className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-full border-[1.5px] border-teal/60 bg-white px-6 text-[14.5px] sm:min-h-12 sm:w-auto sm:text-[15.5px] font-semibold text-teal transition-all duration-300 hover:-translate-y-0.5 hover:border-teal sm:w-auto"
          >
            <BookOpen className="size-4.5" aria-hidden="true" />
            {t("ctaExample")}
          </button>
        </div>

        <p className="mt-4 text-center text-[14px] font-semibold text-teal sm:mt-6 sm:text-[16px]">{t("closing")}</p>

        {/* emergency strip — the only red, and completely still */}
        <div className="mt-5 sm:mt-8">
          <EmergencyStrip />
        </div>
      </div>

      {exampleOpen && <ExampleDialog onClose={() => setExampleOpen(false)} />}
    </section>
  );
}
