"use client";

import { ArrowRight, Phone } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { TiltCard } from "@/components/animations/TiltCard";
import { emergencyContacts } from "@/lib/emergency";
import type { LegalEntry } from "@/lib/legal/types";
import { isListed } from "@/lib/legal/types";
import { topicIcons, topicIds, type TopicId } from "@/lib/legal/topics";
import { routes } from "@/lib/routes";
import { digits } from "@/lib/i18n/digits";
import { EntryView, ReviewNotice, SectionHeading, icons, useLang } from "./shared";

const tones = ["bg-[#e8f1ec]", "bg-[#fcede5]", "bg-[#f7e5ae]/45", "bg-[#dcece5]/70"];

/** Which app tools relate to each topic (navigation only — no legal conclusions). */
const toolsFor: Record<TopicId, (keyof typeof routes)[]> = {
  sextortion: ["evidence", "takedown", "help"], ncii: ["takedown", "evidence", "help"], deepfake: ["takedown", "evidence"],
  fake: ["evidence", "help"], hacked: ["evidence", "help"], stalking: ["evidence", "emergency"], threats: ["emergency", "evidence"],
  doxxing: ["evidence", "takedown"], harassment: ["evidence", "help"], identity: ["evidence", "takedown"],
  unwanted: ["evidence", "help"], coercion: ["evidence", "help"],
};

export function TopicExplorer({ entries }: { entries: LegalEntry[] }) {
  const t = useTranslations("legalPage");
  const lang = useLang();
  const [topic, setTopic] = useState<TopicId>("sextortion");
  const [audience, setAudience] = useState<"adult" | "under18">("adult");
  const child = emergencyContacts.find((c) => c.id === "1098");

  const related = entries.filter((e) => isListed(e) && e.topicIds.includes(topic) && (e.audience === "all" || e.audience === audience));
  const Icon = icons[topicIcons[topic]];

  return (
    <section aria-labelledby="topics-title" className="mx-auto max-w-384 px-4 pt-14 sm:px-6 lg:px-10 lg:pt-20 xl:px-18">
      <SectionHeading id="topics-title" title={t("topics.title")} subtitle={t("topics.subtitle")} />

      <div role="radiogroup" aria-labelledby="topics-title" className="mt-8 grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">
        {topicIds.map((id, i) => {
          const TIcon = icons[topicIcons[id]];
          const selected = id === topic;
          return (
            <TiltCard key={id} max={5} className="rounded-2xl">
              <button
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => setTopic(id)}
                className={`group flex h-full w-full flex-col items-start gap-2 rounded-2xl border p-4 text-left transition-all duration-200 ${
                  selected ? "border-teal bg-teal text-white shadow-lift" : `border-line ${tones[i % tones.length]} hover:-translate-y-0.5 hover:border-teal/40 hover:shadow-soft`
                }`}
              >
                <span className={`grid size-10 place-items-center rounded-xl transition-transform duration-300 group-hover:-rotate-6 ${selected ? "bg-white/15 text-white" : "bg-white text-teal"}`}>
                  <TIcon className="size-5" aria-hidden="true" />
                </span>
                <span className={`text-[15px] font-bold leading-snug ${selected ? "text-white" : "text-heading"}`}>{t(`topics.items.${id}.label`)}</span>
                <span className={`hidden text-[13px] leading-snug sm:block ${selected ? "text-mint" : "text-muted"}`}>{t(`topics.items.${id}.desc`)}</span>
              </button>
            </TiltCard>
          );
        })}
      </div>

      {/* detail panel for the selected topic */}
      <AnimatePresence mode="wait">
        <motion.div
          key={topic}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.2 }}
          aria-live="polite"
          className="mt-6 grid gap-6 rounded-3xl border border-line bg-white p-5 shadow-soft sm:p-7 lg:grid-cols-[1fr_1.2fr]"
        >
          <div>
            <div className="flex items-center gap-3">
              <span className="grid size-12 place-items-center rounded-2xl bg-teal text-white">
                <Icon className="size-6" aria-hidden="true" />
              </span>
              <h3 className="text-[20px] font-bold text-heading">{t(`topics.items.${topic}.label`)}</h3>
            </div>
            <p className="mt-3 text-[15px] leading-relaxed text-ink/85">{t(`topics.items.${topic}.desc`)}</p>

            <p className="mt-5 text-[13.5px] font-semibold text-muted">{t("topics.audience")}</p>
            <div role="radiogroup" className="mt-2 inline-flex rounded-full border border-line bg-sage/60 p-1">
              {(["adult", "under18"] as const).map((a) => (
                <button key={a} type="button" role="radio" aria-checked={audience === a} onClick={() => setAudience(a)} className={`rounded-full px-4 py-1.5 text-[14px] font-semibold transition-colors ${audience === a ? "bg-teal text-white" : "text-teal"}`}>
                  {t(`topics.${a}`)}
                </button>
              ))}
            </div>
            {audience === "under18" && child && (
              <p className="mt-3 text-[14px] text-ink">
                {t("topics.under18Note")}{" "}
                <a href={`tel:${child.tel}`} className="inline-flex items-center gap-1 font-bold text-teal underline-offset-2 hover:underline">
                  <Phone className="size-3.5" aria-hidden="true" />
                  {digits(child.display, lang)}
                </a>
              </p>
            )}

            <p className="mt-5 text-[13.5px] font-semibold text-muted">{t("topics.tools")}</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {toolsFor[topic].map((r) => (
                <Link key={r} href={routes[r]} className="group inline-flex items-center gap-1.5 rounded-full border border-teal/30 bg-white px-3.5 py-1.5 text-[13.5px] font-semibold text-teal hover:bg-sage">
                  {t(`tools.${r as "evidence" | "takedown" | "help" | "emergency"}`)}
                  <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                </Link>
              ))}
            </div>
          </div>

          <div>
            <p className="text-[13.5px] font-semibold text-muted">{t("topics.related")}</p>
            <div className="mt-2 space-y-3">{related.length ? related.map((e) => <EntryView key={e.id} entry={e} />) : <ReviewNotice />}</div>
          </div>
        </motion.div>
      </AnimatePresence>
    </section>
  );
}
