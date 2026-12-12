"use client";

import { ArrowUp, Heart, Phone } from "lucide-react";
import { motion } from "@/lib/reveal";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { Leaf } from "@/components/animations/Decor";
import { LogoMark } from "@/components/brand/Logo";
import { useIsCrisisScreen } from "@/hooks/useIsCrisisScreen";
import { emergencyContacts } from "@/lib/emergency";
import { routes } from "@/lib/routes";
import { smoothScrollTo } from "@/lib/smoothScroll";
import { useReducedMotionSafe } from "@/hooks/useReducedMotionSafe";
import { digits } from "@/lib/i18n/digits";

const ease = [0.22, 1, 0.36, 1] as const;

const dots = [
  { left: "8%", bottom: "18%", size: 5, color: "#F7E5AE", delay: 0 },
  { left: "31%", bottom: "10%", size: 4, color: "#DCECE5", delay: 3 },
  { left: "57%", bottom: "24%", size: 4, color: "#F7E5AE", delay: 6 },
  { left: "79%", bottom: "14%", size: 5, color: "#DCECE5", delay: 1.5 },
  { left: "93%", bottom: "30%", size: 4, color: "#F7E5AE", delay: 4.5 },
];

/** Two copies of one hill shape side by side, so translating by -50% loops seamlessly. */
function Wave({ className, fill }: { className: string; fill: string }) {
  const d = "M0 40C120 12 240 12 360 34S600 62 720 40 960 8 1080 30 1320 60 1440 40V80H0Z";
  return (
    <svg viewBox="0 0 2880 80" preserveAspectRatio="none" className={className} aria-hidden="true" focusable="false">
      <path d={d} fill={fill} />
      <path d={d} fill={fill} transform="translate(1440 0)" />
    </svg>
  );
}

export function SiteFooter() {
  const t = useTranslations();
  const lang = useLocale();
  const reduce = useReducedMotionSafe();
  const crisis = useIsCrisisScreen();
  // The footer never animates (UI review item 3): every block, the tagline included, renders in its final state.
  const still = true;
  void reduce;
  const view = { once: true, margin: "0px 0px -40px 0px" } as const;

  /** Each block animates on its own when it scrolls into view (no reliance on parent variants). */
  const rise = (delay = 0, y = 18) =>
    crisis || still
      ? {}
      : {
          initial: { opacity: 0, y },
          whileInView: { opacity: 1, y: 0 },
          viewport: view,
          transition: { duration: 0.6, delay, ease },
        };

  const columns = [
    {
      title: t("footer.getHelp"),
      links: [
        { href: routes.help, label: t("nav.help") },
        { href: routes.evidence, label: t("footer.evidence") },
        { href: routes.takedown, label: t("footer.takedown") },
        { href: routes.assistant, label: t("footer.assistant") },
      ],
    },
    {
      title: t("footer.learn"),
      links: [
        { href: routes.legal, label: t("nav.legal") },
        { href: routes.resources, label: t("nav.resources") },
        { href: routes.family, label: t("footer.family") },
        { href: routes.awareness, label: t("footer.awareness") },
        { href: routes.about, label: t("nav.about") },
      ],
    },
  ];

  return (
    <footer
      data-still={crisis ? "true" : undefined}
      className="relative mt-16 bg-[linear-gradient(180deg,#164b49_0%,#164b49_100%)] text-[#dce6df] **:focus-visible:outline-sun"
    >
      {/* animated hills along the top edge */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 -top-9.5 h-10 overflow-hidden">
        <Wave className={`absolute bottom-0 h-full w-[200%] opacity-55 ${still ? "" : "animate-wave-slow"}`} fill="#176F65" />
        <Wave className={`absolute bottom-0 h-[80%] w-[200%] ${still ? "" : "animate-wave"} [animation-direction:reverse]`} fill="#164B49" />
      </div>

      {/* drifting leaves and dots (decorative) */}
      {!still && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          <Leaf className="absolute left-[2%] top-[22%] w-4 text-mint/30 animate-sway" />
          <Leaf className="absolute right-[3%] top-[40%] w-4 text-mint/30 animate-sway [animation-delay:-3s]" />
          {dots.map((d, i) => (
            <span
              key={i}
              className="absolute rounded-full animate-drift"
              style={{ left: d.left, bottom: d.bottom, width: d.size, height: d.size, background: d.color, animationDelay: `${d.delay}s` }}
            />
          ))}
        </div>
      )}

      <div className="relative mx-auto max-w-7xl px-4 pb-5 pt-9 sm:px-6 lg:px-10">
        <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-[1.15fr_1.2fr_1.35fr] lg:gap-10">
          {/* brand + mission + tagline */}
          <motion.div {...rise(0)} className="md:col-span-2 lg:col-span-1">
            <Link href={routes.home} className="group inline-flex items-center gap-2.5 rounded-xl">
              <span className="grid size-12 place-items-center rounded-2xl bg-cream p-1 transition-transform duration-500 group-hover:-rotate-3 group-hover:scale-105"><LogoMark className="w-full" /></span>
              <span className="flex flex-col leading-none">
                <span className="text-lg font-bold text-white">{t("brand.name")}</span>
                <span className="mt-1 font-bangla text-[12.5px] text-[#dce6df]">{t("brand.nameBn")}</span>
              </span>
            </Link>
            <p className="mt-3 max-w-sm text-[14px] leading-relaxed text-[#dce6df]">{t("footer.mission")}</p>
            <div className="mt-3 inline-block">
              <motion.p
                className="font-hand text-[1.3rem] leading-tight text-sun"
                initial={still ? false : { clipPath: "inset(0 100% 0 0)" }}
                whileInView={{ clipPath: "inset(0 0% 0 0)" }}
                viewport={view}
                transition={{ duration: 1.1, delay: 0.3, ease }}
              >
                {t("footer.tagline")}
              </motion.p>
              <svg viewBox="0 0 200 12" className="h-2.5 w-full text-coral" aria-hidden="true" focusable="false" preserveAspectRatio="none">
                <motion.path
                  d="M3 8C50 3 120 2 197 5"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  initial={still ? false : { pathLength: 0 }}
                  whileInView={{ pathLength: 1 }}
                  viewport={view}
                  transition={{ duration: 0.9, delay: 1.1, ease }}
                />
              </svg>
            </div>
          </motion.div>

          {/* links: two short lists side by side */}
          <div className="grid grid-cols-2 gap-6">
            {columns.map((col, ci) => (
              <motion.nav key={col.title} {...rise(0.1 + ci * 0.08)} aria-label={col.title}>
                <h2 className="text-[14.5px] font-semibold text-white">{col.title}</h2>
                <ul className="mt-2.5 space-y-1.5">
                  {col.links.map((l) => (
                    <li key={l.href}>
                      <Link href={l.href} className="link-grow text-[14px] text-[#dce6df] hover:text-sun">
                        {l.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </motion.nav>
            ))}
          </div>

          {/* emergency numbers as a compact 2×2 grid */}
          <motion.div {...rise(0.25)}>
            <h2 className="text-[14.5px] font-semibold text-white">{t("footer.emergency")}</h2>
            <ul className="mt-2.5 grid grid-cols-2 gap-2">
              {emergencyContacts.map((c) => (
                <li key={c.id}>
                  <a
                    href={`tel:${c.tel}`}
                    className="group flex h-full items-start gap-2 rounded-xl border border-white/10 bg-white/5 p-2.5 transition-colors hover:border-sun/40 hover:bg-white/10"
                  >
                    <span className="grid size-6 shrink-0 place-items-center rounded-full bg-white/10 text-sun transition-colors group-hover:bg-sun group-hover:text-teal-dark">
                      <Phone className="size-3 group-hover:animate-wiggle" aria-hidden="true" />
                    </span>
                    <span className="min-w-0">
                      <span className="block text-[14px] font-semibold leading-tight text-white group-hover:text-sun">{digits(c.display, lang)}</span>
                      <span className="mt-0.5 block text-[12px] leading-snug text-[#dce6df]">{t(`emergencyNumbers.${c.id}`)}</span>
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          </motion.div>
        </div>

        {/* divider line that draws across */}
        <motion.div
          aria-hidden="true"
          className="mt-7 h-px origin-left bg-white/15"
          initial={still ? false : { scaleX: 0 }}
          whileInView={{ scaleX: 1 }}
          viewport={view}
          transition={{ duration: 1.1, ease }}
        />

        <motion.div
          {...rise(0.2, 10)}
          className="mt-4 flex flex-col gap-3 text-[13px] text-[#dce6df] lg:flex-row lg:items-center lg:justify-between"
        >
          <p className="max-w-2xl">{t("footer.disclaimer")}</p>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <Link href={routes.privacy} className="link-grow inline-flex min-h-11 items-center hover:text-sun">{t("footer.privacy")}</Link>
            <Link href={routes.safety} className="link-grow inline-flex min-h-11 items-center hover:text-sun">{t("footer.safety")}</Link>
            <a
              href="#main"
              onClick={(e) => {
                e.preventDefault();
                smoothScrollTo(0, { immediate: still });
                document.getElementById("main")?.focus({ preventScroll: true });
              }}
              className="group inline-flex min-h-11 items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 py-1 font-medium text-white transition hover:-translate-y-0.5 hover:bg-white/20"
            >
              <ArrowUp className="size-3.5 transition-transform group-hover:-translate-y-0.5" aria-hidden="true" />
              {t("footer.backToTop")}
            </a>
          </div>
        </motion.div>

        <p className="mt-4 flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-center text-[12.5px] text-[#dce6df]">
          <Heart className={`size-3.5 fill-coral text-coral ${still ? "" : "animate-heartbeat"}`} aria-hidden="true" />
          <span className="font-medium text-white">{t("brand.name")}</span>
          <span aria-hidden="true">·</span>
          <span>{t("footer.strip1")}</span>
          <span aria-hidden="true">·</span>
          <span>{t("footer.strip2")}</span>
          <span aria-hidden="true">·</span>
          <span>{t("footer.strip3")}</span>
          <span aria-hidden="true" className="hidden sm:inline">·</span>
          <span className="basis-full sm:basis-auto">{t("footer.humanFirst")} · {t("footer.team")}</span>
        </p>
      </div>
    </footer>
  );
}
