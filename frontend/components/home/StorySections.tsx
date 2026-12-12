"use client";

import { ArrowRight, Phone, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { AnimatedHeading, Marquee } from "@/components/animations/AnimatedText";
import { Reveal } from "@/components/animations/Reveal";
import { HeartOutline, Leaf } from "@/components/animations/Decor";
import { openChat } from "@/lib/chat/conversation";
import { routes } from "@/lib/routes";

export function ClosingCta() {
  const t = useTranslations();
  return (
    <section aria-labelledby="closing-title" className="mx-auto max-w-384 px-4 pt-12 sm:px-6 lg:px-10 lg:pt-16 xl:px-18">
      <Reveal>
        <div className="relative overflow-hidden rounded-[28px] border border-[#dce6df] bg-[linear-gradient(135deg,#e8f1ec_0%,#fcede5_60%,#fcede5_100%)] px-6 py-10 text-center shadow-soft sm:px-12">
          <Leaf className="absolute left-[6%] top-8 w-7 text-teal/35 animate-sway" />
          <Leaf className="absolute bottom-8 right-[7%] w-6 text-teal/35 animate-sway [animation-delay:-4s]" />
          <HeartOutline className="absolute right-[14%] top-8 w-7 text-coral animate-float" />
          <span aria-hidden="true" className="absolute -left-10 -bottom-12 size-40 rounded-full bg-sun/50 blur-2xl" />
          <AnimatedHeading as="h2" id="closing-title" className="relative mx-auto max-w-2xl font-bangla text-[clamp(1.75rem,3.2vw,2.5rem)] font-bold leading-[1.25] text-heading" text={t("closing.title")} />
          <p className="relative mx-auto mt-3 max-w-xl text-[16.5px] text-ink/85">{t("closing.body")}</p>
          <div className="relative mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <Link
              href={routes.assistant}
              onClick={(e) => {
                if (openChat()) e.preventDefault(); // the panel opened over this page
              }}
              className="group inline-flex min-h-13 items-center justify-center gap-2.5 rounded-2xl bg-teal px-7 text-[16.5px] font-semibold text-white shadow-[0_10px_24px_-12px_rgb(23_111_101/0.7)] transition-all duration-300 hover:-translate-y-0.5 hover:bg-teal-600"
            >
              <ShieldCheck className="size-5" aria-hidden="true" />
              {t("hero.primary")}
              <ArrowRight className="size-5 transition-transform group-hover:translate-x-1" aria-hidden="true" />
            </Link>
            <Link
              href={routes.emergency}
              className="inline-flex min-h-13 items-center justify-center gap-2.5 rounded-2xl border-[1.5px] border-teal/70 bg-white/70 px-7 text-[16.5px] font-semibold text-teal transition-all duration-300 hover:-translate-y-0.5 hover:bg-white"
            >
              <Phone className="size-5" aria-hidden="true" />
              {t("closing.secondary")}
            </Link>
          </div>
        </div>
      </Reveal>
    </section>
  );
}

/** Slow band of supportive messages between sections. */
export function AffirmationBand({ set, reverse, tone }: { set: "one" | "two"; reverse?: boolean; tone?: "light" | "dark" }) {
  const t = useTranslations("marquee");
  return (
    <div className="mt-12 lg:mt-16">
      <Marquee items={t.raw(set) as string[]} reverse={reverse} tone={tone} />
    </div>
  );
}
