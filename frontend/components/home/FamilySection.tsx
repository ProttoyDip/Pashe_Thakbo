"use client";

import { ArrowRight, HouseHeart } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { HeartOutline } from "@/components/animations/Decor";
import { TiltCard } from "@/components/animations/TiltCard";
import { routes } from "@/lib/routes";
import familyImg from "@/public/illustrations/family.webp";
import { AnimatedHeading } from "@/components/animations/AnimatedText";

export function FamilySection({ className = "" }: { className?: string }) {
  const t = useTranslations("family");
  return (
    <section
      aria-labelledby="family-title"
      className={`relative overflow-hidden rounded-[22px] border border-[#dce6df] bg-[linear-gradient(150deg,#f2f5ef_0%,#e8f1ec_100%)] shadow-soft ${className}`}
    >
      <div className="flex h-full flex-col-reverse sm:flex-row sm:items-center">
        <div className="relative z-10 flex-1 p-6 sm:py-8 sm:pl-8 sm:pr-2">
          <div className="flex items-center gap-3">
            <span className="grid size-12 shrink-0 place-items-center rounded-full bg-teal text-white shadow-[inset_0_-3px_0_rgb(0_0_0/0.08)]">
              <HouseHeart className="size-6" strokeWidth={1.8} aria-hidden="true" />
            </span>
            <AnimatedHeading as="h2" id="family-title" className="font-bangla text-[1.4rem] font-bold leading-snug text-heading sm:text-[1.5rem]" text={t("title")} />
          </div>
          <p className="mt-4 text-[15.5px] leading-relaxed text-ink/85">{t("body")}</p>
          <Link
            href={routes.family}
            className="group mt-6 inline-flex min-h-12 items-center gap-2 rounded-full border-[1.5px] border-teal/70 bg-white/70 px-6 text-[15.5px] font-semibold text-teal transition-all duration-300 hover:-translate-y-0.5 hover:border-teal hover:bg-white hover:shadow-soft"
          >
            {t("cta")}
            <ArrowRight className="size-[18px] transition-transform group-hover:translate-x-1" aria-hidden="true" />
          </Link>
        </div>

        <div className="relative mx-auto w-[78%] max-w-[330px] shrink-0 pt-6 sm:mx-0 sm:w-[42%] sm:self-end sm:pt-0">
          <div aria-hidden="true" className="absolute inset-[8%] rounded-full bg-[radial-gradient(closest-side,rgba(247,229,174,0.75),transparent)] blur-xl" />
          <HeartOutline className="absolute left-[6%] top-[10%] w-5 text-coral/80 animate-float" />
          <TiltCard max={5} className="rounded-3xl" glow="rgb(255 255 255 / 0)">
            <div className="animate-float-slow">
              <Image
                src={familyImg}
                alt={t("illustrationAlt")}
                sizes="(min-width: 1024px) 330px, 70vw"
                className="mask-fade-soft relative h-auto w-full select-none"
                draggable={false}
              />
            </div>
          </TiltCard>
        </div>
      </div>
    </section>
  );
}
