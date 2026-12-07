"use client";

import { ArrowRight, ChevronDown, CircleHelp, Coffee, Ear, HandHeart, HeartHandshake, Lock, FolderLock, MessageCircleHeart, Scale, ShieldCheck, Siren, Users } from "lucide-react";
import Link from "next/link";
import { motion } from "motion/react";
import { BondhuFace } from "@/components/chat/BondhuFace";
import { useReducedMotionSafe } from "@/hooks/useReducedMotionSafe";
import { useState } from "react";
import { ResourceMini } from "@/components/chat/data";
import { SourceChips } from "@/components/legal/shared";
import { tx, useLang } from "@/components/resources/shared";
import { care, faqs, nextUi, faqUi, helping, myths, mythUi, notRemoved } from "@/lib/takedown/content";
import { routes } from "@/lib/routes";
import { photos, Polaroid, Title, useTakedownData } from "./shared";

/* ---------------------------------------------------------------- myths & facts */

function FlipCard({ m, i }: { m: (typeof myths)[number]; i: number }) {
  const lang = useLang();
  const { byId } = useTakedownData();
  const [flipped, setFlipped] = useState(false);
  const ref = m.ref ? byId(m.ref) : undefined;
  return (
    <li
      tabIndex={0}
      aria-label={`${tx(mythUi.myth, lang)}: ${tx(m.myth, lang)}`}
      onPointerEnter={(e) => e.pointerType === "mouse" && setFlipped(true)}
      onPointerLeave={(e) => e.pointerType === "mouse" && setFlipped(false)}
      onClick={(e) => {
        if ((e.target as HTMLElement).closest("a")) return;
        if ((e.nativeEvent as PointerEvent).pointerType !== "mouse") setFlipped((f) => !f);
      }}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          setFlipped((f) => !f);
        }
      }}
      onBlur={() => setFlipped(false)}
      className="cursor-pointer rounded-2xl [perspective:1000px]"
    >
      <div className={`relative grid h-full transition-transform duration-500 [transform-style:preserve-3d] ${flipped ? "[transform:rotateY(180deg)]" : ""}`}>
        {/* front: the myth */}
        <div aria-hidden={flipped} className={`relative col-start-1 row-start-1 flex flex-col overflow-hidden rounded-2xl border border-line bg-linear-to-br from-white to-peach/50 p-3 shadow-soft sm:p-4 [backface-visibility:hidden] ${i % 2 ? "rotate-[0.6deg]" : "-rotate-[0.6deg]"}`}>
          <CircleHelp aria-hidden="true" className="pointer-events-none absolute bottom-2 right-2 size-16 text-coral/15 sm:size-20" />
          <span className="w-fit rounded-full bg-peach px-2.5 py-0.5 text-[12px] font-bold text-teal-dark">{tx(mythUi.myth, lang)}</span>
          <p className="mt-2 flex-1 text-[13px] font-semibold sm:text-[15px] leading-snug text-heading">“{tx(m.myth, lang)}”</p>
        </div>
        {/* back: the fact */}
        <div aria-hidden={!flipped} className="col-start-1 row-start-1 flex flex-col rounded-2xl border border-teal/25 bg-linear-to-br from-mint to-sage p-3 shadow-soft sm:p-4 [backface-visibility:hidden] [transform:rotateY(180deg)]">
          <span className="flex w-fit items-center gap-1 rounded-full bg-teal px-2.5 py-0.5 text-[12px] font-bold text-white">
            <ShieldCheck className="size-3.5" aria-hidden="true" />
            {tx(mythUi.fact, lang)}
          </span>
          <p className="mt-2 flex-1 text-[12.5px] leading-relaxed text-teal-dark sm:text-[14px]">{tx(m.fact, lang)}</p>
          {m.from === "library" && ref ? (
            <SourceChips item={ref} compact />
          ) : (
            <span className="mt-3 w-fit rounded-full bg-white px-2.5 py-0.5 text-[12px] font-semibold text-teal-dark">{tx(mythUi.team, lang)}</span>
          )}
        </div>
      </div>
    </li>
  );
}

export function Myths() {
  const lang = useLang();
  const { byId } = useTakedownData();
  // a library-backed fact is shown only when its source is publishable
  const list = myths.filter((m) => m.from === "team" || (m.ref && byId(m.ref)));
  return (
    <section aria-labelledby="myth-title" className="mx-auto max-w-6xl px-4 py-6 sm:py-8 sm:px-6">
      <Title id="myth-title" eyebrow={tx(mythUi.eyebrow, lang)} title={tx(mythUi.title, lang)} />
      <ul className="mt-4 grid grid-cols-2 gap-2.5 sm:gap-4 lg:grid-cols-4">
        {list.map((m, i) => (
          <FlipCard key={i} m={m} i={i} />
        ))}
      </ul>
    </section>
  );
}

/* ---------------------------------------------------------------- if it isn't removed (still) */

export function NotRemoved() {
  const lang = useLang();
  const { byId } = useTakedownData();
  const res = ["nlaso", "blast", "pcsw"].map(byId).filter((r) => !!r);
  return (
    <section id="not-removed" aria-labelledby="not-removed-title" data-still="true" className="mx-auto max-w-6xl scroll-mt-28 px-4 pb-6 sm:pb-8 sm:px-6">
      <div className="rounded-3xl border-2 border-sun bg-sun/30 p-4 sm:p-5">
        <h2 id="not-removed-title" className="text-[clamp(1.4rem,2.6vw,1.9rem)] font-bold text-heading">{tx(notRemoved.title, lang)}</h2>
        <p className="mt-2 max-w-3xl text-[15.5px] leading-relaxed text-ink">{tx(notRemoved.body, lang)}</p>
        <ul className="mt-3 space-y-1.5">
          {notRemoved.points.map((p, i) => (
            <li key={i} className="flex gap-2 text-[14.5px] text-teal-dark">
              <span className="mt-2 size-1.5 shrink-0 rounded-full bg-teal" aria-hidden="true" />
              {tx(p, lang)}
            </li>
          ))}
        </ul>
        {res.length > 0 && (
          <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {res.map((r) => (
              <ResourceMini key={r.id} r={r} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

/* ---------------------------------------------------------------- helping someone + taking care */

export function HelpAndCare() {
  const lang = useLang();
  const { byId } = useTakedownData();
  const counselling = byId("care-counselling");
  return (
    <section aria-label={`${tx(helping.title, lang)} · ${tx(care.title, lang)}`} className="mx-auto grid max-w-6xl gap-4 px-4 pb-6 sm:pb-8 sm:px-6 lg:grid-cols-2">
      {/* helping someone else */}
      <div className="flex h-full flex-col rounded-3xl border border-teal/15 bg-linear-to-br from-mint/80 via-white to-sage p-4 shadow-soft transition hover:-translate-y-0.5 hover:shadow-lift">
        <div className="flex gap-4">
          <Polaroid src={photos.friends} cap={lang === "bn" ? "পাশে আছি" : "With you"} tilt={-4} sizes="128px" capClass="text-[13px]" className="w-20 shrink-0 sm:w-28" />
          <div className="min-w-0">
            <h2 className="flex items-center gap-2 text-[16px] font-bold text-heading sm:text-[18px]">
              <Users className="size-5 text-coral" aria-hidden="true" />
              {tx(helping.title, lang)}
            </h2>
            <p className="mt-1 text-[14px] leading-relaxed text-ink/85">{tx(helping.body, lang)}</p>
          </div>
        </div>
        <ul className="mt-3 grid flex-1 content-start gap-1.5 sm:mt-4 sm:gap-2">
          {helping.tips.map((t, k) => {
            const Icon = [Ear, HandHeart, Lock][k];
            return (
              <li key={k} className="flex items-center gap-2.5 rounded-2xl border border-line bg-white/90 px-2.5 py-2 text-[12.5px] sm:gap-3 sm:px-3 sm:py-2.5 sm:text-[13.5px] font-semibold text-teal-dark shadow-soft">
                <span className={`grid size-7 shrink-0 place-items-center rounded-xl sm:size-8 ${["bg-mint text-teal", "bg-peach text-coral", "bg-sun/60 text-teal-dark"][k]}`}>
                  <Icon className="size-4" aria-hidden="true" />
                </span>
                {tx(t, lang)}
              </li>
            );
          })}
        </ul>
        <Link href={routes.family} className="mt-4 inline-flex min-h-11 w-fit items-center gap-1.5 rounded-full bg-teal px-4 text-[13.5px] font-bold text-white hover:bg-teal-600">
          <HeartHandshake className="size-4" aria-hidden="true" />
          {tx(helping.cta, lang)}
          <ArrowRight className="size-3.5" aria-hidden="true" />
        </Link>
      </div>

      {/* taking care */}
      <div className="flex h-full flex-col rounded-3xl border border-line bg-linear-to-br from-peach/70 to-sun/30 p-4 shadow-soft">
        <div className="flex gap-4">
          <Polaroid src={photos.tea} cap={tx(care.polaroid, lang)} tilt={-4} sizes="128px" capClass="text-[12px]" className="w-20 shrink-0 sm:w-28" />
          <div className="min-w-0">
            <h2 className="flex items-center gap-2 text-[16px] font-bold text-heading sm:text-[18px]">
              <Coffee className="size-5 text-coral" aria-hidden="true" />
              {tx(care.title, lang)}
            </h2>
            <p className="mt-2 text-[14.5px] leading-relaxed text-ink/85">{tx(care.body, lang)}</p>
          </div>
        </div>
        {counselling && (
          <div className="mt-4">
            <ResourceMini r={counselling} />
          </div>
        )}
        <div data-still="true" className="mt-auto pt-3">
          <Link href={routes.emergency} className="inline-flex min-h-11 items-center gap-1.5 rounded-full border-2 border-danger/30 bg-white px-4 text-[13.5px] font-bold text-danger hover:bg-danger hover:text-white">
            <Siren className="size-4" aria-hidden="true" />
            {tx(care.emergency, lang)}
          </Link>
        </div>
      </div>
    </section>
  );
}

/* ---------------------------------------------------------------- FAQ (native details — works without JavaScript) */

export function Faq() {
  const lang = useLang();
  const { byId } = useTakedownData();
  return (
    <section aria-labelledby="faq-title" className="mx-auto max-w-4xl px-4 pb-6 sm:pb-8 sm:px-6">
      <Title id="faq-title" eyebrow={tx(faqUi.eyebrow, lang)} title={tx(faqUi.title, lang)} />
      <div className="mt-5 space-y-2.5">
        {faqs.map((f, i) => {
          const ref = f.ref ? byId(f.ref) : undefined;
          return (
            <details key={i} className="group rounded-2xl border border-line bg-white shadow-soft open:border-teal/30">
              <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 px-4 py-2.5 text-[14.5px] font-bold text-heading [&::-webkit-details-marker]:hidden">
                {tx(f.q, lang)}
                <ChevronDown className="size-5 shrink-0 text-teal transition-transform group-open:rotate-180" aria-hidden="true" />
              </summary>
              <div className="px-4 pb-4">
                <p className="text-[14.5px] leading-relaxed text-ink/85">{tx(f.a, lang)}</p>
                {ref && <SourceChips item={ref} compact />}
              </div>
            </details>
          );
        })}
      </div>
    </section>
  );
}

/* ---------------------------------------------------------------- where to go next */

const nextMeta = {
  evidence: { href: routes.evidence, Icon: FolderLock, tone: "from-mint via-white to-white", icon: "bg-teal text-white", btn: "bg-teal text-white hover:bg-teal-600" },
  assistant: { href: routes.assistant, Icon: MessageCircleHeart, tone: "from-peach via-white to-white", icon: "bg-coral text-white", btn: "bg-coral text-white hover:bg-coral/90" },
  legal: { href: routes.legal, Icon: Scale, tone: "from-sun/60 via-white to-white", icon: "bg-teal-dark text-white", btn: "bg-teal-dark text-white hover:bg-teal" },
} as const;

export function Closing() {
  const lang = useLang();
  const reduce = useReducedMotionSafe();
  return (
    <section aria-labelledby="closing-title" className="mx-auto max-w-6xl px-4 pb-8 sm:px-6">
      <Title id="closing-title" eyebrow={tx(nextUi.eyebrow, lang)} title={tx(nextUi.title, lang)} />
      <ul className="mt-4 grid gap-2.5 md:auto-rows-fr md:grid-cols-3 md:gap-3">
        {nextUi.cards.map((c, i) => {
          const m = nextMeta[c.key as keyof typeof nextMeta];
          return (
            <motion.li key={c.key} initial={reduce ? false : { opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.4, delay: i * 0.08 }}>
              <Link href={m.href} className={`group relative flex h-full flex-col overflow-hidden rounded-3xl border border-line bg-linear-to-br p-3.5 sm:p-4 shadow-soft transition hover:-translate-y-1 hover:shadow-lift ${m.tone}`}>
                <span aria-hidden="true" className="absolute -right-6 -top-6 size-24 rounded-full bg-white/60" />
                <span className="relative flex items-center gap-3">
                  {c.key === "assistant" ? (
                    <span className="grid size-11 place-items-center rounded-2xl bg-white shadow-soft">
                      <BondhuFace size={36} warm />
                    </span>
                  ) : (
                    <span className={`grid size-11 place-items-center rounded-2xl shadow-soft ${m.icon}`}>
                      <m.Icon className="size-5" aria-hidden="true" />
                    </span>
                  )}
                  <span className="text-[16.5px] font-bold leading-snug text-heading">{tx(c.title, lang)}</span>
                </span>
                <span className="relative mt-2 flex-1 text-[14px] leading-relaxed text-ink/80">{tx(c.body, lang)}</span>
                <span className={`relative mt-3 inline-flex min-h-10 w-fit items-center gap-1.5 rounded-full px-4 text-[13.5px] font-bold transition ${m.btn}`}>
                  {tx(c.cta, lang)}
                  <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                </span>
              </Link>
            </motion.li>
          );
        })}
      </ul>
    </section>
  );
}
