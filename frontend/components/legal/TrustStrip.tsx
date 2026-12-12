"use client";

import { BadgeCheck, CalendarCheck, Info, Phone, Scale, type LucideIcon } from "lucide-react";
import { motion } from "@/lib/reveal";
import { useTranslations } from "next-intl";
import type { LegalLibrary } from "@/lib/legal/types";
import { isPublishable } from "@/lib/legal/types";
import { digits } from "@/lib/i18n/digits";
import { useLang } from "./shared";

const tiles: Record<string, { Icon: LucideIcon; tone: string }> = {
  sources: { Icon: BadgeCheck, tone: "bg-mint text-teal" },
  checked: { Icon: CalendarCheck, tone: "bg-sun text-teal-dark" },
  review: { Icon: Scale, tone: "bg-peach text-teal-dark" },
  advice: { Icon: Info, tone: "bg-sage text-teal-dark" },
};

/**
 * One calm "about this information" panel (replaces two repeated disclaimers): four trust tiles
 * plus a free-legal-advice call button whose number comes from the library, never hard-coded.
 */
export function TrustStrip({ library }: { library: LegalLibrary }) {
  const t = useTranslations("legalPage");
  const lang = useLang();
  const items = t.raw("trust.items") as { k: string; t: string; d: string }[];
  const nlaso = library.services.find((s) => s.id === "nlaso" && isPublishable(s) && s.phone);

  return (
    <section aria-labelledby="trust-title" className="mx-auto max-w-384 px-4 pt-10 sm:px-6 lg:px-10 xl:px-18">
      <div className="relative overflow-hidden rounded-4xl border border-line bg-white p-5 shadow-soft sm:p-7">
        <span aria-hidden="true" className="absolute -right-16 -top-16 size-48 rounded-full bg-sun/40 blur-3xl" />
        <h2 id="trust-title" className="relative text-[17px] font-bold text-heading">
          {t("trust.title")}
        </h2>
        <ul className="relative mt-4 grid auto-rows-fr gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {items.map((it, i) => {
            const { Icon, tone } = tiles[it.k] ?? tiles.advice;
            return (
              <motion.li
                key={it.k}
                initial={{ opacity: 0, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: i * 0.1, ease: [0.22, 1, 0.36, 1] }}
                className="group flex h-full items-start gap-3 rounded-2xl border border-line bg-cream/60 p-4 transition-all duration-300 hover:-translate-y-1 hover:bg-white hover:shadow-soft"
              >
                <span className={`grid size-11 shrink-0 place-items-center rounded-2xl transition-transform duration-500 group-hover:-rotate-6 group-hover:scale-110 ${tone}`}>
                  <Icon className="size-5" aria-hidden="true" />
                </span>
                <span>
                  <span className="block text-[15px] font-bold leading-snug text-heading">{it.t}</span>
                  <span className="mt-0.5 block text-[13px] leading-snug text-muted">{it.d}</span>
                </span>
              </motion.li>
            );
          })}
        </ul>
        {nlaso?.phone && (
          <div className="relative mt-4 flex flex-col gap-3 rounded-2xl bg-teal px-4 py-3.5 text-white sm:flex-row sm:items-center sm:justify-between">
            <p className="text-[14.5px] font-medium">{t("trust.cta")}</p>
            <a
              href={`tel:${nlaso.phone.replace(/[^\d+]/g, "")}`}
              className="group inline-flex w-fit items-center gap-2 rounded-full bg-white px-4 py-2 text-[15px] font-bold text-teal transition-transform hover:-translate-y-0.5"
            >
              <Phone className="size-4 transition-transform group-hover:rotate-12" aria-hidden="true" />
              {t("trust.call")} {digits(nlaso.phone, lang)}
            </a>
          </div>
        )}
      </div>
    </section>
  );
}
