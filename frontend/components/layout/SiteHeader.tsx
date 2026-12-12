"use client";

import { ArrowRight, Menu, Phone, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { LogoMark } from "@/components/brand/Logo";
import { emergencyContacts } from "@/lib/emergency";
import { primaryNav, routes } from "@/lib/routes";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { QuickExitButton } from "./QuickExit";
import { ScrollProgress } from "./ScrollProgress";

function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}

/** Slim, always-visible line to emergency numbers (DESIGN.md: help bar on every page). */
function HelpBar() {
  const t = useTranslations("helpBar");
  return (
    <div className="bg-teal-dark text-[#f2f5ef]">
      {/* Every emergency number one tap away on every screen, no sideways swipe: a 4-column grid on phones, one line from sm. */}
      <div className="mx-auto grid max-w-[1536px] grid-cols-4 items-center px-2 text-[13.5px] sm:flex sm:min-h-9 sm:justify-between sm:gap-3 sm:px-6 sm:py-1 lg:px-10 xl:px-[72px]">
        <p className="contents leading-snug sm:flex sm:min-w-0 sm:items-center sm:gap-2">
          <Phone className="hidden size-3.5 shrink-0 text-sun sm:block" aria-hidden="true" />
          <span className="hidden sm:inline">{t("lead")}:</span>
          <span className="contents sm:flex sm:items-center sm:gap-1">
            {emergencyContacts.map((c, i) => (
              <span key={c.id} className="flex items-center justify-center sm:shrink-0">
                {i > 0 && <span className="hidden px-0.5 text-white/40 sm:inline" aria-hidden="true">·</span>}
                <a
                  href={`tel:${c.tel}`}
                  aria-label={t("call", { number: c.display })}
                  className="inline-flex min-h-11 min-w-11 items-center justify-center whitespace-nowrap px-1 font-semibold text-white underline-offset-4 hover:underline"
                >
                  {c.id === "pcsw" ? "PCSW" : c.id === "cid" ? "CID" : c.display}
                </a>
              </span>
            ))}
          </span>
        </p>
        <Link
          href={routes.emergency}
          className="group col-span-2 inline-flex min-h-11 shrink-0 items-center justify-center gap-1 font-semibold text-sun underline-offset-4 hover:underline sm:min-h-0"
        >
          {t("cta")}
          <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
        </Link>
      </div>
    </div>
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
        <div className="mx-auto flex h-[68px] max-w-[1536px] items-center justify-between gap-2 sm:gap-4 px-4 sm:px-6 lg:h-[74px] lg:px-10 xl:px-[72px]">
          <Link href={routes.home} aria-label={t("brand.homeLabel")} className="group flex shrink-0 items-center gap-2 rounded-xl sm:gap-2.5">
            <LogoMark preload className="w-10 sm:w-12 drop-shadow-[0_2px_3px_rgb(23_63_60/0.15)] transition-transform duration-500 group-hover:-rotate-3 group-hover:scale-105 lg:w-14" />
            <span className="flex flex-col leading-none max-[359px]:hidden">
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

          <div className="flex items-center gap-2 sm:gap-3">
            <LanguageSwitcher className="hidden sm:block" />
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
                  <LanguageSwitcher className="sm:hidden" />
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
