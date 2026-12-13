"use client";

import { Phone } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { emergencyContacts } from "@/lib/emergency";
import { digits } from "@/lib/i18n/digits";

/** Plain, still list of tap-to-call numbers. Tapping opens the dialler; nothing is dialled automatically. */
export function EmergencyList({ compact = false, urgent = false }: { compact?: boolean; urgent?: boolean }) {
  const lang = useLocale();
  const t = useTranslations();
  return (
    <ul className={`grid gap-3 ${compact ? "sm:grid-cols-2" : "sm:grid-cols-2"}`}>
      {emergencyContacts.map((c) => (
        <li key={c.id} className="h-full">
          <a
            href={`tel:${c.tel}`}
            className={`flex h-full items-center gap-4 rounded-2xl border border-line bg-white ${compact ? "p-4" : "p-5"} ${urgent ? "hover:border-danger" : "hover:border-teal"}`}
          >
            <span className={`grid size-12 shrink-0 place-items-center rounded-full text-white ${urgent ? "bg-danger" : "bg-teal-dark"}`}>
              <Phone className="size-5" aria-hidden="true" />
            </span>
            <span className="min-w-0">
              <span className={`block font-bold tracking-wide text-heading ${compact ? "text-xl" : "text-2xl"}`}>{digits(c.display, lang)}</span>
              <span className="block text-[15px] leading-snug text-muted">{t(`emergencyNumbers.${c.id}`)}</span>
            </span>
            <span className={`ml-auto hidden shrink-0 rounded-full px-3 py-1 text-[14px] font-semibold sm:inline ${urgent ? "bg-danger text-white" : "bg-sage text-teal"}`}>
              {t("emergency.callNow")}
            </span>
          </a>
        </li>
      ))}
    </ul>
  );
}
