"use client";

import { ArrowRight, Eye, HandCoins, ImageOff, KeyRound, MapPinned, MessageSquareWarning, RotateCw, ScanFace, UserX, type LucideIcon } from "lucide-react";
import { motion } from "motion/react";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { HeartOutline, Leaf } from "@/components/animations/Decor";
import { routes } from "@/lib/routes";

type Key = "sextortion" | "leaked" | "deepfake" | "fake" | "hacked" | "stalking" | "threats" | "doxxing";

const types: { key: Key; Icon: LucideIcon; tone: string; back: string }[] = [
  { key: "sextortion", Icon: HandCoins, tone: "bg-coral text-white", back: "#fcede5" },
  { key: "leaked", Icon: ImageOff, tone: "bg-[#f28e76] text-white", back: "#fcede5" },
  { key: "deepfake", Icon: ScanFace, tone: "bg-sun text-teal-dark", back: "#fcede5" },
  { key: "fake", Icon: UserX, tone: "bg-[#f28e76] text-white", back: "#fcede5" },
  { key: "hacked", Icon: KeyRound, tone: "bg-sun text-teal-dark", back: "#fcede5" },
  { key: "stalking", Icon: Eye, tone: "bg-[#f28e76] text-white", back: "#fcede5" },
  { key: "threats", Icon: MessageSquareWarning, tone: "bg-coral text-white", back: "#fcede5" },
  { key: "doxxing", Icon: MapPinned, tone: "bg-[#f28e76] text-white", back: "#fcede5" },
];

const ease = [0.22, 1, 0.36, 1] as const;
const view = { once: true, margin: "0px 0px -60px 0px" } as const;

/**
 * Dark panel of 3D flip cards. Front: big number, icon, name. Back: the explanation.
 * Flips on hover (mouse), tap (touch) or keyboard (Enter/Space). Both faces stay in the
 * DOM, so screen readers always get the full text.
 */
export function AbuseTypes() {
  const t = useTranslations("abuse");
  const locale = useLocale();
  const [flipped, setFlipped] = useState<Set<Key>>(new Set());
  const num = new Intl.NumberFormat(locale === "bn" ? "bn-BD" : "en", { minimumIntegerDigits: 2 });

  const toggle = (k: Key) =>
    setFlipped((prev) => {
      const next = new Set(prev);
      if (next.has(k)) next.delete(k);
      else next.add(k);
      return next;
    });

  return (
    <section aria-labelledby="abuse-title" className="mx-auto max-w-384 px-4 pt-12 sm:px-6 lg:px-10 lg:pt-16 xl:px-18">
      <div className="relative">
        {/* a few floating leaves and a heart (no outer panel) */}
        <Leaf className="absolute bottom-8 right-[7%] w-6 text-teal/35 animate-sway [animation-delay:-4s]" />
        <Leaf className="absolute left-[6%] top-8 w-7 text-teal/35 animate-sway" />
        <HeartOutline className="absolute right-[14%] top-8 w-7 text-coral animate-float" />

        {/* heading */}
        <div className="relative mx-auto max-w-3xl text-center">
          <motion.p
            className="inline-flex items-center gap-2 rounded-full border border-[#f7e5ae] bg-white/80 px-3 py-1 text-[13.5px] font-semibold text-teal"
            initial={{ opacity: 0, y: 10 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={view}
            transition={{ duration: 0.6, ease }}
          >
            <span className="size-1.5 rounded-full bg-coral" aria-hidden="true" />
            {t("eyebrow")}
          </motion.p>
          <h2 id="abuse-title" className="mt-4 font-bangla text-[clamp(1.85rem,3.6vw,2.7rem)] font-bold leading-tight text-heading">
            <motion.span
              className="inline-block"
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={view}
              transition={{ duration: 0.7, ease }}
            >
              {t("titlePre")}
            </motion.span>{" "}
            <motion.span
              className="inline-block -rotate-2 font-hand font-normal text-teal"
              initial={{ opacity: 0, scale: 0.8, rotate: -8 }}
              whileInView={{ opacity: 1, scale: 1, rotate: -2 }}
              viewport={view}
              transition={{ type: "spring", stiffness: 200, damping: 14, delay: 0.3 }}
            >
              {t("titleHand")}
            </motion.span>
          </h2>
          <p className="mt-3 text-[16px] leading-[1.85] text-ink/80">{t("subtitle")}</p>
        </div>

        {/* flip cards */}
        <ul className="relative mx-auto mt-10 grid max-w-5xl gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {types.map(({ key, Icon, tone, back }, i) => {
            const isFlipped = flipped.has(key);
            return (
              <motion.li
                key={key}
                className="perspective-[1100px]"
                initial={{ opacity: 0, y: 28, rotateX: 12 }}
                whileInView={{ opacity: 1, y: 0, rotateX: 0 }}
                viewport={view}
                transition={{ duration: 0.65, delay: (i % 4) * 0.08 + Math.floor(i / 4) * 0.12, ease }}
              >
                <button
                  type="button"
                  aria-pressed={isFlipped}
                  onClick={() => toggle(key)}
                  className="group block h-40 w-full rounded-[20px] text-left outline-offset-4 sm:h-44"
                >
                  <span
                    className={`relative block size-full transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] transform-3d [@media(hover:hover)]:group-hover:rotate-y-180 group-focus-visible:rotate-y-180 ${
                      isFlipped ? "rotate-y-180" : ""
                    }`}
                  >
                    {/* front */}
                    <span className="absolute inset-0 flex flex-col overflow-hidden rounded-[20px] border border-line bg-white p-5 shadow-soft transition-shadow group-hover:shadow-lift backface-hidden">
                      <span aria-hidden="true" className={`absolute inset-x-0 top-0 h-1.5 ${tone}`} />
                      <span className="flex items-start justify-between">
                        <span className={`grid size-11 place-items-center rounded-2xl shadow-[0_8px_18px_-8px_rgb(0_0_0/0.5)] ${tone}`}>
                          <Icon className="size-5" strokeWidth={2} aria-hidden="true" />
                        </span>
                        <span className="font-hand text-[2.2rem] leading-none text-coral/40" aria-hidden="true">
                          {num.format(i + 1)}
                        </span>
                      </span>
                      <span className="mt-auto block font-bangla text-[1.2rem] font-bold leading-snug text-heading">{t(`items.${key}.title`)}</span>
                      <span className="mt-1.5 inline-flex items-center gap-1.5 text-[13px] font-medium text-muted" aria-hidden="true">
                        <RotateCw className="size-3.5 transition-transform duration-700 group-hover:rotate-180" />
                        {t("flipHint")}
                      </span>
                    </span>

                    {/* back */}
                    <span
                      className="absolute inset-0 flex flex-col rounded-[20px] border border-white p-5 shadow-lift rotate-y-180 backface-hidden"
                      style={{ background: back }}
                    >
                      <span className="flex items-center gap-2">
                        <span className={`grid size-8 place-items-center rounded-xl ${tone}`}>
                          <Icon className="size-4" strokeWidth={2} aria-hidden="true" />
                        </span>
                        <span className="font-bangla text-[1.05rem] font-bold leading-snug text-heading">{t(`items.${key}.title`)}</span>
                      </span>
                      <span className="mt-2.5 block text-[14px] leading-relaxed text-ink">{t(`items.${key}.body`)}</span>
                      <span className="mt-auto inline-flex items-center gap-1.5 text-[12.5px] font-medium text-muted" aria-hidden="true">
                        <RotateCw className="size-3.5" />
                        {t("flipBack")}
                      </span>
                    </span>
                  </span>
                </button>
              </motion.li>
            );
          })}
        </ul>

        <motion.div
          className="relative mt-10 text-center"
          initial={{ opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={view}
          transition={{ duration: 0.6, delay: 0.3, ease }}
        >
          <Link
            href={routes.help}
            className="group inline-flex min-h-12 items-center gap-2 rounded-full bg-teal px-6 font-semibold text-white shadow-[0_10px_24px_-12px_rgb(23_111_101/0.7)] transition-all duration-300 hover:-translate-y-0.5 hover:bg-teal-600"
          >
            {t("cta")}
            <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
          </Link>
        </motion.div>
      </div>
    </section>
  );
}
