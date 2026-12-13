"use client";

import { Phone, TriangleAlert } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { emergencyContacts } from "@/lib/emergency";
import { digits } from "@/lib/i18n/digits";

/** The only place in this section that uses red. Completely still — no animation. */
export function EmergencyStrip() {
  const t = useTranslations();
  const lang = useLocale();
  return (
    <section data-still="true" aria-labelledby="help-emergency-title" className="rounded-2xl border-2 border-danger/25 bg-white p-3 sm:rounded-3xl sm:p-5">
      <h3 id="help-emergency-title" className="flex items-center gap-2 text-[16px] font-bold text-danger sm:text-[18px]">
        <TriangleAlert className="size-5" aria-hidden="true" />
        {t("howTo.emergencyTitle")}
      </h3>
      <ul className="mt-3 grid grid-cols-1 gap-2 min-[360px]:grid-cols-2 sm:gap-3 lg:grid-cols-3">
        {emergencyContacts.map((c) => (
          <li key={c.id} className="h-full">
            <a
              href={`tel:${c.tel}`}
              aria-label={`${t("howTo.call")} ${digits(c.display, lang)} — ${t(`emergencyNumbers.${c.id}`)}`}
              className="flex h-full min-h-14 flex-col items-start gap-1.5 rounded-xl border border-danger/20 bg-peach px-2 py-2 hover:border-danger sm:flex-row sm:items-center sm:gap-3 sm:rounded-2xl sm:px-3.5 sm:py-2.5"
            >
              <span className="grid size-8 shrink-0 place-items-center rounded-full bg-danger text-white sm:size-10">
                <Phone className="size-4 sm:size-5" aria-hidden="true" />
              </span>
              <span className="min-w-0">
                {/* one line always: sizes and columns are chosen so 01320-000888 fits every tile */}
                <span className="block whitespace-nowrap text-[14px] font-bold leading-tight tracking-normal text-heading sm:text-[17px] lg:text-[18px]">{digits(c.display, lang)}</span>
                <span className="block text-[11.5px] leading-snug text-muted sm:text-[13px]">{t(`emergencyNumbers.${c.id}`)}</span>
              </span>
            </a>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-[12px] text-muted sm:text-[13.5px]">{t("howTo.emergencyNote")}</p>
    </section>
  );
}
