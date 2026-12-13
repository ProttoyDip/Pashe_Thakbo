"use client";

import { ArrowRight, Check, Copy, Menu, Phone, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { LogoMark } from "@/components/brand/Logo";
import { Sheet } from "@/components/chat/Overlays";
import { emergencyContacts } from "@/lib/emergency";
import { primaryNav, routes } from "@/lib/routes";
import { LanguageSwitcher, LanguageToggle } from "./LanguageSwitcher";
import { QuickExitButton } from "./QuickExit";
import { ScrollProgress } from "./ScrollProgress";
import { digits } from "@/lib/i18n/digits";

function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}

/** Desktop: the full, labelled line of emergency numbers (DESIGN.md: help bar on every page). Phones use EmergencyButton. */
function HelpBar() {
  const lang = useLocale();
  const t = useTranslations("helpBar");
  const tn = useTranslations("emergencyNumbers");
  return (
    <div className="hidden bg-teal-dark text-[#f2f5ef] lg:block">
      <div className="mx-auto flex min-h-9 max-w-[1536px] items-center justify-between gap-3 px-10 py-1 text-[13.5px] xl:px-[72px]">
        <p className="flex min-w-0 items-center gap-2 leading-snug">
          <Phone className="size-3.5 shrink-0 text-sun" aria-hidden="true" />
          <span>{t("lead")}:</span>
          <span className="flex items-center gap-1">
            {emergencyContacts.map((c, i) => (
              <span key={c.id} className="flex items-center justify-center sm:shrink-0">
                {i > 0 && <span className="px-0.5 text-white/40" aria-hidden="true">·</span>}
                <a
                  href={`tel:${c.tel}`}
                  title={tn(c.id)}
                  aria-label={`${t("call", { number: digits(c.display, lang) })}, ${tn(c.id)}`}
                  className="inline-flex min-h-11 min-w-11 items-center justify-center whitespace-nowrap px-1 font-semibold text-white underline-offset-4 hover:underline"
                >
                  {c.id === "pcsw" || c.id === "cid" ? `${c.id.toUpperCase()} ${digits(c.display, lang)}` : digits(c.display, lang)}
                </a>
              </span>
            ))}
          </span>
        </p>
        <Link
          href={routes.emergency}
          className="group inline-flex min-h-11 shrink-0 items-center justify-center gap-1 font-semibold text-sun underline-offset-4 hover:underline"
        >
          {t("cta")}
          <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
        </Link>
      </div>
    </div>
  );
}

/**
 * Phones and tablets, in the header row. One-tap rule: emergency help is never more than one tap away, so a red ৯৯৯
 * button calls the national emergency number directly (the dialler opens; nothing is dialled by itself), and the
 * "জরুরি" button next to it opens every number with its name, call and copy.
 */
function CallNational() {
  const lang = useLocale();
  const t = useTranslations("helpBar");
  const tn = useTranslations("emergencyNumbers");
  const c = emergencyContacts.find((x) => x.id === "999");
  if (!c) return null;
  return (
    <a
      href={`tel:${c.tel}`}
      aria-label={t("callOne", { number: digits(c.display, lang), name: tn(c.id) })}
      className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-full bg-danger px-2 text-[15px] font-bold text-white lg:hidden"
    >
      {digits(c.display, lang)}
    </a>
  );
}

function EmergencyButton() {
  const lang = useLocale();
  const t = useTranslations("helpBar");
  const tn = useTranslations("emergencyNumbers");
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState<string | null>(null);
  const copyTimer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(copyTimer.current), []);
  const copy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(id);
      window.clearTimeout(copyTimer.current); // a second copy restarts the timer instead of being cut short
      copyTimer.current = window.setTimeout(() => setCopied(null), 1500);
    } catch {
      /* clipboard blocked: the number is on screen and callable */
    }
  };
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full bg-teal-dark px-3 text-[15px] font-bold text-white min-[420px]:px-3.5 lg:hidden"
      >
        <Phone className="size-4 text-sun max-[419px]:hidden" aria-hidden="true" />
        <span className="min-[420px]:hidden">{t("shortXs")}</span>
        <span className="max-[419px]:hidden">{t("short")}</span>
      </button>
      <Sheet open={open} onClose={() => setOpen(false)} title={t("sheetTitle")}>
        <ul className="grid gap-2">
          {emergencyContacts.map((c) => (
            <li key={c.id} className="flex items-center gap-2 rounded-2xl border border-line bg-white p-2">
              <a href={`tel:${c.tel}`} aria-label={`${t("call", { number: digits(c.display, lang) })}, ${tn(c.id)}`} className="flex min-h-12 min-w-0 flex-1 items-center gap-3 rounded-xl px-2">
                <span className="grid size-10 shrink-0 place-items-center rounded-full bg-teal-dark text-white"><Phone className="size-4" aria-hidden="true" /></span>
                <span className="min-w-0">
                  <span className="block whitespace-nowrap text-[16px] font-bold tracking-normal text-heading min-[360px]:text-[18px]">{digits(c.display, lang)}</span>
                  <span className="block text-[14px] leading-snug text-muted">{tn(c.id)}</span>
                </span>
              </a>
              <button
                type="button"
                onClick={() => copy(c.id, c.display)}
                aria-label={t("copyLabel", { number: digits(c.display, lang) })}
                className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center gap-1 rounded-full border border-line px-3 text-[14px] font-semibold text-teal-dark"
              >
                {copied === c.id ? <Check className="size-4" aria-hidden="true" /> : <Copy className="size-4" aria-hidden="true" />}
                <span aria-live="polite">{copied === c.id ? t("copied") : t("copy")}</span>
              </button>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-[14px] text-muted">{t("note")}</p>
      </Sheet>
    </>
  );
}

export function SiteHeader() {
  const t = useTranslations();
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Close the mobile menu on navigation.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- route changed, collapse the menu
    setMenuOpen(false);
  }, [pathname]);

  return (
    <header className="sticky top-0 z-40">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-2 focus:z-50 focus:rounded-full focus:bg-white focus:px-4 focus:py-2 focus:text-teal focus:shadow-lift"
      >
        {t("nav.skip")}
      </a>
      <HelpBar />
      <div
        className={`relative border-b transition-[background-color,box-shadow,border-color] duration-300 ${
          scrolled
            ? "border-line bg-paper/90 shadow-[0_6px_24px_-18px_rgb(23_63_60/0.35)] backdrop-blur-md"
            : "border-line/70 bg-paper"
        }`}
      >
        <div className="mx-auto flex h-14 max-w-[1536px] items-center justify-between gap-2 sm:gap-4 px-2 min-[420px]:px-3 sm:h-[68px] sm:px-6 lg:h-[74px] lg:px-10 xl:px-[72px]">
          <Link href={routes.home} aria-label={t("brand.homeLabel")} className="tap group flex shrink-0 items-center gap-2 rounded-xl sm:gap-2.5">
            <LogoMark preload className="w-10 sm:w-12 drop-shadow-[0_2px_3px_rgb(23_63_60/0.15)] transition-transform duration-500 group-hover:-rotate-3 group-hover:scale-105 lg:w-14" />
            <span className="flex flex-col leading-none max-[419px]:hidden">
              <span className="text-[21px] font-bold tracking-[-0.01em] text-teal-dark lg:text-[23px]">{t("brand.name")}</span>
              <span className="mt-1 font-bangla text-[12.5px] font-medium text-muted lg:text-[13px]">{t("brand.subtitle")}</span>
            </span>
          </Link>

          <nav aria-label={t("nav.main")} className="hidden xl:block">
            <ul className="flex items-center gap-1">
              {primaryNav.map((item) => {
                const active = isActive(pathname, item.href);
                return (
                  <li key={item.key} className="relative">
                    <Link
                      href={item.href}
                      aria-current={active ? "page" : undefined}
                      className={`relative block rounded-lg px-4 py-2 text-[15.5px] transition-colors ${
                        active ? "font-semibold text-teal" : "font-medium text-ink/85 hover:text-teal"
                      }`}
                    >
                      {t(`nav.${item.key}`)}
                      {active && (
                        <motion.span
                          layoutId="nav-underline"
                          className="absolute inset-x-4 -bottom-0.5 h-[3px] rounded-full bg-teal"
                          transition={{ type: "spring", stiffness: 380, damping: 32 }}
                        />
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>

          {/* below 1024 px: the one-tap bn/en toggle instead of the menu switcher (two languages, same job) and tight gaps;
              the full switcher and sm:gap-3 made the row wider than the screen at 640-1023 px (17 px spare at 640 en; sm:gap-3
              adds 24). Below 360 px the toggle hides too (the menu keeps the switcher), or the row is wider than 320 px */}
          <div className="flex items-center gap-1 min-[420px]:gap-1.5 lg:gap-3">
            <CallNational />
            <EmergencyButton />
            <LanguageSwitcher className="hidden lg:block" />
            <LanguageToggle className="max-[359px]:hidden lg:hidden" />
            <QuickExitButton />
            <button
              ref={menuButtonRef}
              type="button"
              aria-expanded={menuOpen}
              aria-controls="mobile-menu"
              aria-label={menuOpen ? t("nav.closeMenu") : t("nav.openMenu")}
              onClick={() => setMenuOpen((v) => !v)}
              className="inline-flex size-11 items-center justify-center rounded-full border border-line bg-white/70 text-teal-dark transition hover:bg-white xl:hidden"
            >
              {menuOpen ? <X className="size-5" aria-hidden="true" /> : <Menu className="size-5" aria-hidden="true" />}
            </button>
          </div>
        </div>

        <ScrollProgress />
        <AnimatePresence initial={false}>
          {menuOpen && (
            <motion.nav
              id="mobile-menu"
              aria-label={t("nav.main")}
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
              className="overflow-hidden border-t border-line bg-paper xl:hidden"
              onKeyDown={(e) => {
                if (e.key === "Escape") {
                  e.preventDefault();
                  setMenuOpen(false);
                  menuButtonRef.current?.focus();
                }
              }}
            >
              <div className="mx-auto max-w-[1536px] px-4 pb-5 pt-2 sm:px-6 lg:px-10">
                <ul className="grid gap-1 sm:grid-cols-2">
                  {primaryNav.map((item) => {
                    const active = isActive(pathname, item.href);
                    return (
                      <li key={item.key}>
                        <Link
                          href={item.href}
                          aria-current={active ? "page" : undefined}
                          className={`flex min-h-12 items-center justify-between rounded-xl px-4 text-[17px] transition ${
                            active ? "bg-sage font-semibold text-teal" : "text-ink hover:bg-sage/70"
                          }`}
                        >
                          {t(`nav.${item.key}`)}
                          <ArrowRight className="size-4 opacity-60" aria-hidden="true" />
                        </Link>
                      </li>
                    );
                  })}
                </ul>
                <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-line pt-4">
                  <LanguageSwitcher className="sm:hidden" up />
                  <Link
                    href={routes.emergency}
                    className="inline-flex min-h-11 items-center gap-2 rounded-full bg-teal-dark px-5 font-semibold text-white"
                  >
                    <Phone className="size-4" aria-hidden="true" />
                    {t("helpBar.cta")}
                  </Link>
                </div>
              </div>
            </motion.nav>
          )}
        </AnimatePresence>
      </div>
    </header>
  );
}
