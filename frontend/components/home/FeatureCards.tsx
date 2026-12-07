"use client";

import { ArrowRight, CircleX, FileText, Scale, Users, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { Reveal } from "@/components/animations/Reveal";
import { TiltCard } from "@/components/animations/TiltCard";
import { routes } from "@/lib/routes";

type Feature = {
  key: "evidence" | "takedown" | "legal" | "support";
  href: string;
  Icon: LucideIcon;
  card: string;
  icon: string;
  arrow: string;
  glow: string;
};

const features: Feature[] = [
  {
    key: "evidence",
    href: routes.evidence,
    Icon: FileText,
    card: "bg-[#f2f5ef] border-[#dce6df]",
    icon: "bg-teal",
    arrow: "text-teal",
    glow: "rgb(220 236 229 / 0.9)",
  },
  {
    key: "takedown",
    href: routes.takedown,
    Icon: CircleX,
    card: "bg-[#fcede5] border-[#f7e5ae]",
    icon: "bg-coral",
    arrow: "text-teal",
    glow: "rgb(255 226 214 / 0.9)",
  },
  {
    key: "legal",
    href: routes.legal,
    Icon: Scale,
    card: "bg-[#e8f1ec] border-[#dce6df]",
    icon: "bg-teal",
    arrow: "text-teal",
    glow: "rgb(214 233 225 / 0.9)",
  },
  {
    key: "support",
    href: routes.resources,
    Icon: Users,
    card: "bg-[#fcede5] border-[#f7e5ae]",
    icon: "bg-sun",
    arrow: "text-[#64736e]",
    glow: "rgb(250 236 196 / 0.95)",
  },
];

export function FeatureCards() {
  const t = useTranslations("features");
  return (
    <section aria-labelledby="features-title" className="mx-auto max-w-384 px-4 pt-8 sm:px-6 lg:px-10 lg:pt-7 xl:px-18">
      <h2 id="features-title" className="sr-only">
        {t("heading")}
      </h2>
      <ul className="grid auto-rows-fr gap-4 sm:grid-cols-2 sm:gap-5 xl:grid-cols-4 xl:gap-6">
        {features.map(({ key, href, Icon, card, icon, arrow, glow }, i) => (
          <Reveal as="li" key={key} delay={i * 0.08} className="h-full">
            <TiltCard glow={glow} className="h-full rounded-[22px]">
              <Link
                href={href}
                className={`group relative flex h-full flex-col transform-3d rounded-[22px] border p-5 sm:min-h-46 sm:p-6 shadow-soft transition-[box-shadow,transform] duration-300 hover:-translate-y-1 hover:shadow-lift lg:p-7 ${card}`}
              >
                <span
                  className={`grid size-13 place-items-center rounded-full text-white shadow-[inset_0_-3px_0_rgb(0_0_0/0.08),0_6px_14px_-8px_rgb(0_0_0/0.35)] transition-transform duration-500 group-hover:-translate-y-0.5 group-hover:-rotate-6 ${icon}`}
                  style={{ transform: "translateZ(30px)" }}
                >
                  <Icon className="size-6" strokeWidth={1.8} aria-hidden="true" />
                </span>
                <h3 className="mt-5 font-bangla text-[1.3rem] font-bold leading-snug text-heading">{t(`${key}.title`)}</h3>
                <p className="mt-1.5 pr-10 text-[15.5px] leading-relaxed text-ink/80">{t(`${key}.body`)}</p>
                <span
                  aria-hidden="true"
                  className={`absolute bottom-5 right-5 grid size-9 place-items-center rounded-full bg-white/70 shadow-[0_1px_2px_rgb(0_0_0/0.05)] transition-all duration-300 group-hover:bg-white group-hover:shadow-soft ${arrow}`}
                >
                  <ArrowRight className="size-4.5 transition-transform duration-300 group-hover:translate-x-0.5" />
                </span>
              </Link>
            </TiltCard>
          </Reveal>
        ))}
      </ul>
    </section>
  );
}
