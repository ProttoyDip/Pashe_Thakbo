"use client";

import { ArrowRight } from "lucide-react";
import { motion } from "motion/react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { HeartOutline, Leaf, Sparkle } from "@/components/animations/Decor";
import { Reveal } from "@/components/animations/Reveal";
import { Polaroid } from "@/components/media/Polaroid";
import type { SceneKey } from "@/lib/scenes";

const ease = [0.22, 1, 0.36, 1] as const;
const view = { once: true, margin: "0px 0px -80px 0px" } as const;

/** Split off the first visible letter, keeping Bangla vowel signs/conjuncts attached. */
function splitFirstLetter(text: string): [string, string] {
  const seg = new Intl.Segmenter(undefined, { granularity: "grapheme" });
  const first = seg.segment(text)[Symbol.iterator]().next().value?.segment ?? "";
  return [first, text.slice(first.length)];
}

/** Final resting place of each polaroid in the fan (percent of the stage). */
const fan: { scene: SceneKey; left: string; top: string; rotate: number; tape: string }[] = [
  { scene: "teaStall", left: "0%", top: "4%", rotate: -7, tape: "bg-[#f7e5ae]/80" },
  { scene: "campusWalk", left: "45%", top: "0%", rotate: 5, tape: "bg-[#dcece5]/85" },
  { scene: "noticeBoard", left: "4%", top: "53%", rotate: 4, tape: "bg-[#fcede5]/85" },
  { scene: "campusGate", left: "46%", top: "50%", rotate: -4, tape: "bg-[#f7e5ae]/80" },
];


export function SceneGallery() {
  const t = useTranslations("gallery");
  const [front, setFront] = useState<number | null>(null);
  const [dropLetter, p1Rest] = splitFirstLetter(t("p1"));

  return (
    <section aria-labelledby="gallery-title" className="mx-auto max-w-384 px-4 pt-12 sm:px-6 lg:px-10 lg:pt-16 xl:px-18">
      <div className="relative overflow-hidden rounded-4xl border border-[#fcede5] bg-[linear-gradient(135deg,#f8f7ef_0%,#fcede5_55%,#f2f5ef_100%)] px-5 py-10 shadow-soft sm:px-10 lg:px-14 lg:py-14">
        {/* dotted paper texture + soft glows */}
        <span aria-hidden="true" className="absolute inset-0 bg-[radial-gradient(rgb(23_111_101/0.09)_1px,transparent_1px)] bg-size-[22px_22px]" />
        <span aria-hidden="true" className="absolute -left-16 -top-16 size-64 rounded-full bg-sun/40 blur-3xl" />
        <span aria-hidden="true" className="absolute -bottom-20 right-10 size-72 rounded-full bg-mint/70 blur-3xl" />
        <Leaf className="absolute right-[6%] top-8 w-6 text-teal/35 animate-sway" />
        <HeartOutline className="absolute bottom-10 left-[44%] w-6 text-coral/70 animate-float" />

        <div className="relative grid items-center gap-12 lg:grid-cols-[0.9fr_1.1fr] lg:gap-10">
          {/* ——— text: editorial style ——— */}
          <div>
            <Reveal>
              <p className="inline-flex items-center gap-2 text-[14px] font-semibold text-teal">
                <span className="h-px w-8 bg-coral" aria-hidden="true" />
                {t("eyebrow")}
              </p>
            </Reveal>

            <h2 id="gallery-title" className="mt-4">
              <motion.span
                className="block font-hand text-[clamp(2.4rem,4.6vw,3.6rem)] leading-[1.1] text-teal"
                initial={{ opacity: 0, x: -24, rotate: -2 }}
                whileInView={{ opacity: 1, x: 0, rotate: -2 }}
                viewport={view}
                transition={{ duration: 0.8, ease }}
              >
                {t("titleA")}
              </motion.span>
              <motion.span
                className="relative mt-1 inline-block font-bangla text-[clamp(1.7rem,3vw,2.35rem)] font-bold leading-tight text-heading"
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={view}
                transition={{ duration: 0.8, delay: 0.25, ease }}
              >
                {t("titleB")}
                <svg viewBox="0 0 300 14" preserveAspectRatio="none" className="absolute -bottom-2 left-0 h-3 w-full text-coral" aria-hidden="true">
                  <motion.path
                    d="M3 10C80 3 200 2 297 7"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="3"
                    strokeLinecap="round"
                    initial={{ pathLength: 0 }}
                    whileInView={{ pathLength: 1 }}
                    viewport={view}
                    transition={{ duration: 1, delay: 0.8, ease }}
                  />
                </svg>
              </motion.span>
            </h2>

            {/* paragraph 1 with a drop letter */}
            <Reveal delay={0.15}>
              <p className="mt-8 text-[16.5px] leading-[1.9] text-ink/85">
                <span className="float-left mr-2.5 mt-1 grid size-14 place-items-center rounded-2xl bg-teal font-bangla text-[2rem] font-bold leading-none text-white shadow-[0_10px_20px_-10px_rgb(23_111_101/0.8)]">
                  {dropLetter}
                </span>
                {p1Rest}
              </p>
            </Reveal>

            {/* paragraph 2 as a side note */}
            <Reveal delay={0.25}>
              <p className="mt-5 border-l-[3px] border-teal/60 pl-4 text-[15.5px] italic leading-[1.85] text-teal-dark/90">{t("p2")}</p>
            </Reveal>

            <Reveal delay={0.35}>
              <p className="mt-6 inline-flex items-center gap-2 font-hand text-[1.25rem] text-teal">
                <Sparkle className="w-4 text-coral" />
                {t("album")}
                <ArrowRight className="size-4 animate-float" aria-hidden="true" />
              </p>
            </Reveal>
          </div>

          {/* ——— polaroid fan (md+) ——— */}
          <div className="relative mx-auto hidden aspect-[0.9] w-full max-w-135 md:block">
            {fan.map((f, i) => (
              <motion.div
                key={f.scene}
                className="group absolute w-[54%] cursor-pointer"
                style={{ left: f.left, top: f.top, zIndex: front === i ? 20 : i + 1 }}
                initial={{ opacity: 0, x: `${(50 - parseFloat(f.left)) * 1.2}%`, y: `${(40 - parseFloat(f.top)) * 1.2}%`, rotate: 0, scale: 0.9 }}
                whileInView={{ opacity: 1, x: "0%", y: "0%", rotate: f.rotate, scale: 1 }}
                whileHover={{ rotate: 0, scale: 1.07, y: "-4%" }}
                viewport={view}
                transition={{ type: "spring", stiffness: 120, damping: 16, delay: 0.15 + i * 0.12 }}
                onHoverStart={() => setFront(i)}
                onHoverEnd={() => setFront(null)}
                onFocus={() => setFront(i)}
                tabIndex={0}
              >
                <Polaroid scene={f.scene} tape={f.tape} sizes="(min-width: 1024px) 300px, 45vw" />
              </motion.div>
            ))}
          </div>

          {/* ——— mobile: swipeable polaroids ——— */}
          <ul data-lenis-prevent className="-mx-5 flex snap-x snap-mandatory gap-5 overflow-x-auto overflow-y-hidden px-8 pb-4 pt-4 scrollbar-none md:hidden [&::-webkit-scrollbar]:hidden">
            {fan.map((f, i) => (
              <li key={f.scene} className="w-[72%] max-w-75 shrink-0 snap-center" style={{ transform: `rotate(${i % 2 ? 2 : -2}deg)` }}>
                <Polaroid scene={f.scene} tape={f.tape} sizes="72vw" />
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
