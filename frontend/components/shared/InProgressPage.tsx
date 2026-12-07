"use client";

import { ArrowLeft, Construction } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { EmergencyList } from "@/components/emergency/EmergencyList";
import { Scene3D } from "@/components/media/Scene3D";
import { routes } from "@/lib/routes";
import type { SceneKey } from "@/lib/scenes";
import type bn from "@/locales/bn.json";
import { AnimatedHeading } from "@/components/animations/AnimatedText";

export type PendingPageKey = keyof (typeof bn)["pending"]["pages"];

/** The illustrated scene shown at the top of each inner page. */
const pageScene: Record<PendingPageKey, SceneKey> = {
  help: "campusWalk",
  assistant: "teaStall",
  evidence: "library",
  takedown: "banyanBench",
  legal: "noticeBoard",
  resources: "campusGate",
  family: "family",
  awareness: "campusSteps",
  about: "campusSteps",
  privacy: "library",
  safety: "banyanBench",
};

/**
 * Honest placeholder for sections not built yet (DESIGN.md: "Honest labels", "Never a dead end").
 * It never pretends a feature works, and always offers real help.
 */
export function InProgressPage({ page }: { page: PendingPageKey }) {
  const t = useTranslations("pending");
  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
      <div className="grid items-center gap-8 lg:grid-cols-[1.1fr_1fr] lg:gap-12">
      <div>
      <span className="inline-flex items-center gap-2 rounded-full border border-[#f7e5ae] bg-[#fcede5] px-3 py-1 text-[13.5px] font-semibold text-[#64736e]">
        <Construction className="size-4" aria-hidden="true" />
        {t("badge")}
      </span>
      <AnimatedHeading as="h1" className="mt-4 font-bangla text-[clamp(2rem,5vw,2.8rem)] font-bold leading-tight text-heading" text={t(`pages.${page}`)} immediate />
      <p className="mt-3 text-[17px] text-ink/85">{t("body")}</p>
      </div>
      <div className="mx-auto w-full max-w-[420px] px-2 pb-6">
        <Scene3D scene={pageScene[page]} turn={-6} preload sizes="(min-width: 1024px) 45vw, 90vw" />
      </div>
      </div>
      <div className="mx-auto max-w-3xl">

      <h2 className="mt-8 text-[17px] font-semibold text-heading">{t("meanwhile")}</h2>
      <div className="mt-4">
        <EmergencyList compact />
      </div>

      <Link
        href={routes.home}
        className="mt-8 inline-flex min-h-12 items-center gap-2 rounded-full border-[1.5px] border-teal/70 bg-white/70 px-6 font-semibold text-teal hover:bg-white"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        {t("home")}
      </Link>
      </div>
    </div>
  );
}
