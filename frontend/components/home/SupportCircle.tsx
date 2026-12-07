"use client";

import { ArrowRight, HeartHandshake, Scale, ShieldCheck, Users, type LucideIcon } from "lucide-react";
import { motion } from "motion/react";
import Image from "next/image";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { HeartOutline, Leaf, Sparkle } from "@/components/animations/Decor";
import { routes } from "@/lib/routes";
import { scenes } from "@/lib/scenes";

const ease = [0.22, 1, 0.36, 1] as const;
const view = { once: true, margin: "0px 0px -60px 0px" } as const;

/** Node layout on desktop (percent of the stage) and the curve that joins it to the centre. */
const nodes: { Icon: LucideIcon; tone: string; pos: string; path: string; float: string }[] = [
  { Icon: Scale, tone: "bg-[#fcede5] text-[#64736e]", pos: "left-0 top-[4%]", path: "M50 50 C 38 40, 26 28, 17 16", float: "[animation-delay:-1s]" },
  { Icon: HeartHandshake, tone: "bg-[#fcede5] text-teal", pos: "right-0 top-[4%]", path: "M50 50 C 62 40, 74 28, 83 16", float: "[animation-delay:-3s]" },
  { Icon: ShieldCheck, tone: "bg-sage text-teal", pos: "left-0 bottom-[4%]", path: "M50 50 C 38 60, 26 72, 17 84", float: "[animation-delay:-5s]" },
  { Icon: Users, tone: "bg-[#fcede5] text-[#64736e]", pos: "right-0 bottom-[4%]", path: "M50 50 C 62 60, 74 72, 83 84", float: "[animation-delay:-2s]" },
];

function NodeCard({ i, title, sub }: { i: number; title: string; sub: string }) {
  const { Icon, tone } = nodes[i];
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-line bg-white/95 p-3.5 shadow-lift backdrop-blur transition-transform duration-300 hover:-translate-y-1">
      <span className={`grid size-11 shrink-0 place-items-center rounded-2xl ${tone}`}>
        <Icon className="size-5" strokeWidth={2} aria-hidden="true" />
      </span>
      <span className="min-w-0">
        <span className="block text-[15px] font-bold leading-snug text-heading">{title}</span>
        <span className="block text-[13px] leading-snug text-muted">{sub}</span>
      </span>
    </div>
  );
}

export function SupportCircle() {
  const t = useTranslations("human");
  const ts = useTranslations("scenes");
  const items = t.raw("nodes") as { title: string; sub: string }[];
  const choices = t.raw("choices") as string[];
  const post = t("titlePost");

  // Wide rounded frame so the whole (≈2:1) scene stays visible — no faces cropped.
  const center = (
    <div className="relative mx-auto w-full max-w-[340px] sm:max-w-[380px]">
      {/* rings follow the frame's shape */}
      <span aria-hidden="true" className="absolute -inset-4 animate-ping rounded-[44px] border-2 border-coral/25 [animation-duration:3s]" />
      <span aria-hidden="true" className="absolute -inset-8 rounded-[56px] border border-dashed border-teal/25" />
      <motion.div
        className="relative overflow-hidden rounded-[32px] border-[6px] border-white bg-white shadow-[0_30px_60px_-28px_rgb(23_63_60/0.6)]"
        initial={{ opacity: 0, scale: 0.8 }}
        whileInView={{ opacity: 1, scale: 1 }}
        viewport={view}
        transition={{ type: "spring", stiffness: 120, damping: 16 }}
      >
        <Image
          src={scenes.campusSteps}
          alt={ts("campusSteps.alt")}
          sizes="(min-width: 640px) 380px, 340px"
          quality={75}
          className="h-auto w-full"
        />
      </motion.div>
      <span className="absolute -bottom-4 left-1/2 inline-flex -translate-x-1/2 items-center gap-1.5 rounded-full border-[3px] border-white bg-teal px-5 py-1.5 font-hand text-[1.35rem] leading-none text-sun shadow-lift">
        {t("center")}
      </span>
    </div>
  );

  return (
    <section aria-labelledby="human-title" className="relative mx-auto max-w-384 overflow-hidden px-4 pt-14 sm:px-6 lg:px-10 lg:pt-20 xl:px-18">
      <Leaf className="absolute left-[6%] top-24 w-6 text-teal/35 animate-sway" />
      <HeartOutline className="absolute right-[8%] top-20 w-6 text-coral/70 animate-float" />

      {/* heading */}
      <div className="mx-auto max-w-3xl text-center">
        <motion.p
          className="inline-flex items-center gap-2 rounded-full bg-sage px-3 py-1 text-[13.5px] font-semibold text-teal"
          initial={{ opacity: 0, y: 10 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={view}
          transition={{ duration: 0.6, ease }}
        >
          <Sparkle className="w-3 text-coral" />
          {t("eyebrow")}
        </motion.p>
        <motion.h2
          id="human-title"
          className="relative isolate mt-4 font-bangla text-[clamp(1.9rem,3.8vw,2.8rem)] font-bold leading-tight text-heading"
          initial={{ opacity: 0, y: 18, filter: "blur(6px)" }}
          whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }}
          viewport={view}
          transition={{ duration: 0.8, ease }}
        >
          {t("titlePre")}{" "}
          <span className="relative inline-block whitespace-nowrap">
            <motion.span
              aria-hidden="true"
              className="absolute inset-x-[-0.15em] bottom-[0.08em] top-[0.45em] -z-10 origin-left -rotate-1 rounded-md bg-sun"
              initial={{ scaleX: 0 }}
              whileInView={{ scaleX: 1 }}
              viewport={view}
              transition={{ duration: 0.7, delay: 0.5, ease }}
            />
            <span className="relative">{t("titleMark")}</span>
          </span>
          {post ? ` ${post}` : null}
        </motion.h2>
        <p className="mx-auto mt-4 max-w-2xl text-[16.5px] leading-[1.85] text-ink/85">{t("p1")}</p>
      </div>

      {/* ——— desktop: circle of support ——— */}
      <div className="relative mx-auto mt-10 hidden h-[480px] max-w-4xl md:block">
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full" aria-hidden="true">
          {nodes.map((n, i) => (
            <g key={i}>
              <motion.path
                d={n.path}
                fill="none"
                stroke="#dce6df"
                strokeWidth="3"
                vectorEffect="non-scaling-stroke"
                initial={{ pathLength: 0 }}
                whileInView={{ pathLength: 1 }}
                viewport={view}
                transition={{ duration: 0.9, delay: 0.3 + i * 0.15, ease }}
              />
              <path
                d={n.path}
                fill="none"
                stroke="#176f65"
                strokeWidth="2"
                strokeDasharray="4 12"
                strokeLinecap="round"
                vectorEffect="non-scaling-stroke"
                className="animate-dash-flow opacity-60"
              />
            </g>
          ))}
        </svg>
        <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">{center}</div>
        {items.map((it, i) => (
          <motion.div
            key={it.title}
            className={`absolute w-[250px] ${nodes[i].pos}`}
            initial={{ opacity: 0, scale: 0.8, y: 10 }}
            whileInView={{ opacity: 1, scale: 1, y: 0 }}
            viewport={view}
            transition={{ type: "spring", stiffness: 180, damping: 16, delay: 0.6 + i * 0.12 }}
          >
            <div className={`animate-float ${nodes[i].float}`}>
              <NodeCard i={i} title={it.title} sub={it.sub} />
            </div>
          </motion.div>
        ))}
      </div>

      {/* ——— mobile: centre then cards ——— */}
      <div className="mt-12 md:hidden">
        {center}
        <ul className="mt-10 grid gap-3">
          {items.map((it, i) => (
            <motion.li
              key={it.title}
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={view}
              transition={{ duration: 0.5, delay: i * 0.08, ease }}
            >
              <NodeCard i={i} title={it.title} sub={it.sub} />
            </motion.li>
          ))}
        </ul>
      </div>

      {/* choice + CTA */}
      <div className="mx-auto mt-10 max-w-3xl text-center">
        <div className="flex flex-wrap items-center justify-center gap-2">
          <span className="font-hand text-[1.4rem] text-teal-dark">{t("choiceLead")}</span>
          {choices.map((c, i) => (
            <motion.span
              key={c}
              className="rounded-full border border-[#dce6df] bg-white px-3.5 py-1.5 text-[14.5px] font-semibold text-teal shadow-[0_1px_2px_rgb(0_0_0/0.05)]"
              initial={{ opacity: 0, scale: 0.6 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={view}
              transition={{ type: "spring", stiffness: 340, damping: 18, delay: 0.2 + i * 0.12 }}
              whileHover={{ y: -3 }}
            >
              {c}
            </motion.span>
          ))}
        </div>
        <p className="mx-auto mt-4 max-w-xl text-[15.5px] leading-relaxed text-muted">{t("p2")}</p>
        <Link
          href={routes.resources}
          className="group mt-6 inline-flex min-h-12 items-center gap-2 rounded-full bg-teal px-6 text-[15.5px] font-semibold text-white shadow-[0_10px_24px_-12px_rgb(23_111_101/0.7)] transition-all duration-300 hover:-translate-y-0.5 hover:bg-teal-600"
        >
          {t("cta")}
          <ArrowRight className="size-4.5 transition-transform group-hover:translate-x-1" aria-hidden="true" />
        </Link>
      </div>
    </section>
  );
}
