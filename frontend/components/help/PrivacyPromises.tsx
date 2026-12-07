"use client";

import { LogOut, MessageSquareOff, Smartphone, UserX, type LucideIcon } from "lucide-react";
import { useTranslations } from "next-intl";

/**
 * Four promises that match how the app actually behaves today: there is no login anywhere,
 * nothing typed is stored by the app, evidence hashing runs only in the browser (nothing is
 * uploaded), and quick exit is on every page.
 */
const icons: LucideIcon[] = [UserX, MessageSquareOff, Smartphone, LogOut];

export function PrivacyPromises() {
  const t = useTranslations("howTo");
  const items = t.raw("promises") as string[];
  return (
    <div className="rounded-2xl border border-line bg-white/80 p-2.5 sm:rounded-3xl sm:p-4">
      <h3 className="sr-only">{t("promisesTitle")}</h3>
      <ul className="grid auto-rows-fr grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-4">
        {items.map((label, i) => {
          const Icon = icons[i];
          return (
            <li key={label} className="flex items-center gap-2 rounded-xl bg-sage/60 px-2 py-2 sm:gap-3 sm:rounded-2xl sm:px-3 sm:py-2.5">
              <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-white text-teal sm:size-9 sm:rounded-xl">
                <Icon className="size-4.5" strokeWidth={1.8} aria-hidden="true" />
              </span>
              <span className="text-[12.5px] font-semibold leading-snug text-heading sm:text-[14px]">{label}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
