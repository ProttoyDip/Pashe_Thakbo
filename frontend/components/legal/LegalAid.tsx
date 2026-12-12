"use client";

import { ChevronDown, Clock, ExternalLink, Landmark, Mail, Phone } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { isPublishable, shownStatus, type LegalService } from "@/lib/legal/types";
import { digits } from "@/lib/i18n/digits";
import { ReviewNotice, SectionHeading, SourceChips, StatusBadge, useLang } from "./shared";

/** Legal aid cards. Phone numbers, websites and hours come only from verified database rows. */
function ServiceCard({ id, name, svc }: { id: string; name: string; svc?: LegalService }) {
  const t = useTranslations("legalPage");
  const lang = useLang();
  const ok = svc && isPublishable(svc);
  return (
    <article className="group relative flex h-full overflow-hidden rounded-3xl border border-line bg-white shadow-soft transition-all duration-300 hover:-translate-y-1 hover:rotate-[-0.6deg] hover:shadow-lift">
      {/* ticket stub */}
      <div className="relative flex w-16 shrink-0 flex-col items-center justify-center gap-1.5 bg-teal px-1.5 text-center text-white">
        <Landmark className="size-6 transition-transform duration-500 group-hover:scale-110" aria-hidden="true" />
        <span className="text-[10.5px] font-semibold uppercase tracking-wide text-mint">{t("aid.ticket")}</span>
        {/* perforation */}
        <span aria-hidden="true" className="absolute inset-y-3 -right-px border-r-2 border-dashed border-white/60" />
        <span aria-hidden="true" className="absolute -right-3 -top-3 size-6 rounded-full bg-cream" />
        <span aria-hidden="true" className="absolute -bottom-3 -right-3 size-6 rounded-full bg-cream" />
      </div>
      <div className="flex min-w-0 flex-1 flex-col p-4">
        <h3 className="text-[16px] font-bold leading-snug text-heading">{ok && svc ? svc.name[lang] : name}</h3>
        {ok && svc?.orgType && <p className="text-[13px] text-muted">{svc.orgType[lang]}</p>}
        <div className="mt-2">
          <StatusBadge status={shownStatus(svc)} />
        </div>
        <div className="pt-3">
          {ok && svc ? (
            <div className="text-[14px]">
              {svc.provides && <p className="leading-snug text-ink">{svc.provides[lang]}</p>}
              <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1.5">
              {svc.phone && (
                <a href={`tel:${svc.phone.replace(/[^\d+]/g, "")}`} className="flex items-center gap-1.5 font-bold text-teal hover:underline">
                  <Phone className="size-4" aria-hidden="true" /> {digits(svc.phone, lang)}
                </a>
              )}
              {svc.email && (
                <a href={`mailto:${svc.email}`} className="flex min-w-0 items-center gap-1.5 break-all text-teal hover:underline">
                  <Mail className="size-4 shrink-0" aria-hidden="true" /> {svc.email}
                </a>
              )}
              {svc.website && (
                <a href={svc.website} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 text-teal hover:underline">
                  <ExternalLink className="size-4" aria-hidden="true" /> {t("aid.website")}
                </a>
              )}
              {svc.hours && (
                <p className="flex items-center gap-1.5 text-muted">
                  <Clock className="size-4" aria-hidden="true" /> {t("aid.hours")}: {svc.hours[lang]}
                </p>
              )}
              </div>
              <SourceChips item={svc} compact />
            </div>
          ) : (
            <ReviewNotice>{t("aid.pending")}</ReviewNotice>
          )}
        </div>
      </div>
      <span className="sr-only">{id}</span>
    </article>
  );
}

export function LegalAid({ services }: { services: LegalService[] }) {
  const t = useTranslations("legalPage");
  const [more, setMore] = useState(false);
  const primary = t.raw("aid.primary") as string[];
  const secondary = t.raw("aid.secondary") as string[];
  const svc = (id: string) => services.find((s) => s.id === id && s.status !== "missing_source");
  const card = (id: string) => <ServiceCard id={id} name={t(`aid.services.${id}`)} svc={svc(id)} />;

  return (
    <section aria-labelledby="aid-title" className="mx-auto max-w-384 px-4 pt-14 sm:px-6 lg:px-10 lg:pt-20 xl:px-18">
      <div className="mx-auto max-w-5xl">
        <SectionHeading id="aid-title" title={t("aid.title")} />
      </div>
      <ul className="mx-auto mt-6 grid max-w-5xl auto-rows-fr gap-4 md:grid-cols-2">
        {primary.map((id) => <li key={id} className="h-full">{card(id)}</li>)}
      </ul>
      <button type="button" aria-expanded={more} aria-controls="aid-more" onClick={() => setMore((m) => !m)} className="mx-auto mt-5 flex items-center gap-2 rounded-full border border-teal/40 bg-white px-5 py-2.5 text-[14.5px] font-semibold text-teal hover:bg-sage">
        {more ? t("aid.less") : t("aid.more")}
        <ChevronDown className={`size-4 transition-transform duration-300 ${more ? "rotate-180" : ""}`} aria-hidden="true" />
      </button>
      <AnimatePresence initial={false}>
        {more && (
          <motion.ul id="aid-more" initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.3 }} className="mx-auto mt-5 grid max-w-5xl auto-rows-fr gap-4 overflow-hidden md:grid-cols-2">
            {secondary.map((id) => <li key={id} className="h-full">{card(id)}</li>)}
          </motion.ul>
        )}
      </AnimatePresence>
    </section>
  );
}
