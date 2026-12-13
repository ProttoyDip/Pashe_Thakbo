"use client";

import { NextIntlClientProvider } from "next-intl";
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { SITE, titleFor } from "@/lib/pageMeta";
import { defaultLocale, locales, messages, type Locale } from "./config";

// The only thing this site stores on the device: the language flag.
const STORAGE_KEY = "lang";
const OLD_KEY = "pt-locale";

type LocaleContextValue = { locale: Locale; setLocale: (next: Locale) => void };
const LocaleContext = createContext<LocaleContextValue | null>(null);

/**
 * Bangla is rendered on the server by default. A saved English preference is applied
 * after hydration. Only this preference is stored on the device (see docs/PRIVACY.md).
 */
export function LocaleProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(defaultLocale);

  useEffect(() => {
    try {
      const old = localStorage.getItem(OLD_KEY);
      if (old) {
        localStorage.setItem(STORAGE_KEY, old);
        localStorage.removeItem(OLD_KEY);
      }
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved && (locales as readonly string[]).includes(saved) && saved !== defaultLocale) {
        // eslint-disable-next-line react-hooks/set-state-in-effect -- reading a browser-only preference after hydration
        setLocaleState(saved as Locale);
      }
    } catch {
      /* storage blocked: stay on the default */
    }
  }, []);

  const pathname = usePathname();
  useEffect(() => {
    document.documentElement.lang = locale;
    // Neutral tab title (the site name only) in the chosen language; set again on every route change.
    const want = titleFor(locale);
    document.title = want;
    // Next can write the server's (Bangla) <title> after this effect on a client navigation: put the chosen
    // language back. Only one site name is swapped for the other; any other title (quick exit's) is left alone.
    const names: string[] = Object.values(SITE);
    const mo = new MutationObserver(() => {
      if (document.title !== want && names.includes(document.title)) document.title = want;
    });
    mo.observe(document.head, { subtree: true, childList: true, characterData: true });
    return () => mo.disconnect();
  }, [locale, pathname]);

  const setLocale = useCallback((next: Locale) => {
    setLocaleState(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      /* ignore */
    }
  }, []);

  return (
    <LocaleContext.Provider value={{ locale, setLocale }}>
      <NextIntlClientProvider locale={locale} messages={messages[locale]} timeZone="Asia/Dhaka">
        {children}
      </NextIntlClientProvider>
    </LocaleContext.Provider>
  );
}

export function useLocaleSwitch() {
  const ctx = useContext(LocaleContext);
  if (!ctx) throw new Error("useLocaleSwitch must be used inside <LocaleProvider>");
  return ctx;
}
