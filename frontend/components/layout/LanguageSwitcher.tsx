"use client";

import { Check, ChevronDown, Globe } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useTranslations } from "next-intl";
import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { locales, localeNames } from "@/lib/i18n/config";
import { useLocaleSwitch } from "@/lib/i18n/LocaleProvider";

const MENU_W = 176; // w-44
const EDGE = 8;

/** `up`: the list opens above the button (the mobile menu clips anything below its bottom edge: overflow-hidden for its height animation). */
export function LanguageSwitcher({ className = "", up = false }: { className?: string; up?: boolean }) {
  const t = useTranslations("nav");
  const { locale, setLocale } = useLocaleSwitch();
  const [open, setOpen] = useState(false);
  // anchored to the trigger's right edge; flipped to its left edge when that would run off the screen (mobile menu)
  const [flip, setFlip] = useState(false);
  const menuId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    const current = locales.indexOf(locale);
    requestAnimationFrame(() => itemRefs.current[current]?.focus());
    return () => document.removeEventListener("pointerdown", onDown);
  }, [open, locale]);

  const onMenuKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const idx = itemRefs.current.findIndex((el) => el === document.activeElement);
    if (e.key === "Escape") {
      e.preventDefault(); // keep Esc from triggering quick exit while the menu is open
      setOpen(false);
      buttonRef.current?.focus();
    } else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      const dir = e.key === "ArrowDown" ? 1 : -1;
      itemRefs.current[(idx + dir + locales.length) % locales.length]?.focus();
    } else if (e.key === "Tab") {
      setOpen(false);
    }
  };

  return (
    <div ref={rootRef} className={`relative ${className}`} onKeyDown={open ? onMenuKey : undefined}>
      <button
        ref={buttonRef}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={menuId}
        aria-label={`${t("language")}: ${localeNames[locale]}`}
        onClick={() => {
          const r = buttonRef.current?.getBoundingClientRect();
          setFlip(!!r && r.right - MENU_W < EDGE);
          setOpen((v) => !v);
        }}
        className="inline-flex min-h-11 items-center gap-2 rounded-full border border-line bg-white/70 px-4 text-[15px] font-medium text-ink shadow-[0_1px_0_rgb(255_255_255/0.8)_inset] transition hover:border-teal/30 hover:bg-white"
      >
        <Globe className="size-[18px] text-teal" aria-hidden="true" />
        <span lang={locale}>{localeNames[locale]}</span>
        <ChevronDown
          className={`size-4 text-muted transition-transform ${open ? "rotate-180" : ""}`}
          aria-hidden="true"
        />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            id={menuId}
            role="menu"
            aria-label={t("language")}
            initial={{ opacity: 0, y: up ? 6 : -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: up ? 6 : -6, scale: 0.98 }}
            transition={{ duration: 0.16 }}
            className={`absolute z-50 w-44 max-w-[calc(100vw-1rem)] rounded-2xl border border-line bg-white p-1.5 shadow-lift ${up ? "bottom-full mb-2" : "mt-2"} ${flip ? `left-0 ${up ? "origin-bottom-left" : "origin-top-left"}` : `right-0 ${up ? "origin-bottom-right" : "origin-top-right"}`}`}
          >
            {locales.map((l, i) => (
              <button
                key={l}
                ref={(el) => {
                  itemRefs.current[i] = el;
                }}
                type="button"
                role="menuitemradio"
                aria-checked={l === locale}
                lang={l}
                onClick={() => {
                  setLocale(l);
                  setOpen(false);
                  buttonRef.current?.focus();
                }}
                className="flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-[15px] text-ink hover:bg-sage focus-visible:bg-sage"
              >
                {localeNames[l]}
                {l === locale && <Check className="size-4 text-teal" aria-hidden="true" />}
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/** Phones: one tap switches to the other language (there are two). Shows the language it switches to. */
export function LanguageToggle({ className = "" }: { className?: string }) {
  const t = useTranslations("nav");
  const { locale, setLocale } = useLocaleSwitch();
  const next = locale === "bn" ? "en" : "bn";
  const short = next === "en" ? "EN" : "বাং";
  return (
    <button
      type="button"
      onClick={() => setLocale(next)}
      aria-label={`${t("changeLanguage")}: ${localeNames[next]}`}
      lang={next}
      className={`grid min-h-11 min-w-11 place-items-center rounded-full border border-line bg-white/70 px-2 text-[14px] font-semibold text-teal sm:px-3 ${className}`}
    >
      {/* the target language: short on phones (the 360 px header has no room), its full name from 640 px */}
      <span className="sm:hidden">{short}</span>
      <span className="hidden sm:inline">{localeNames[next]}</span>
    </button>
  );
}
