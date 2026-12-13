"use client";

import { ArrowRight, Check, ExternalLink, HeartHandshake, Phone, Users } from "lucide-react";
import Image from "next/image";
import { AnimatePresence } from "motion/react";
import { motion } from "@/lib/reveal";
import { SourceChips } from "@/components/legal/shared";
import { isPublishable } from "@/lib/legal/types";
import type { Audience, CategoryId, Resource } from "@/lib/resources/types";
import { categoryIds } from "@/lib/resources/types";
import { audienceMeta, categoryMeta, ui } from "@/lib/resources/ui";
import { RevealWords } from "./Scenes";
import { resIcons, SectionTitle, tx, useLang } from "./shared";
import { digits } from "@/lib/i18n/digits";

const num = (n: number, lang: "bn" | "en") => n.toLocaleString(lang === "bn" ? "bn-BD" : "en");

/* ------------------------------------------------------------ categories */

export function CategoryExplorer({ counts, cat, setCat }: { counts: Record<CategoryId, number>; cat: CategoryId | null; setCat: (c: CategoryId | null) => void }) {
  const lang = useLang();
  return (
    <div className="pt-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <SectionTitle id="cats-title" title={tx(ui.cats.title, lang)} />
        {cat && (
          <button type="button" onClick={() => setCat(null)} className="min-h-11 rounded-full border border-teal/40 bg-white px-4 text-[14px] font-semibold text-teal hover:bg-sage">
            {tx(ui.cats.all, lang)}
          </button>
        )}
      </div>
      <ul className="-mx-4 mt-5 flex snap-x snap-mandatory gap-3 overflow-x-auto overflow-y-hidden px-4 pb-3 pt-2 sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 md:grid-cols-3 xl:grid-cols-5" aria-labelledby="cats-title">
        {categoryIds.map((c, i) => {
          const m = categoryMeta[c];
          const Icon = resIcons[m.icon];
          const on = cat === c;
          return (
            <motion.li
              key={c}
              // no opacity: cards scrolled off to the side in the phone snap-row must never sit invisible
              initial={{ y: 18 }}
              whileInView={{ y: 0 }}
              transition={{ duration: 0.3, delay: (i % 5) * 0.05 }}
              className="w-60 shrink-0 snap-start sm:w-auto"
              style={{ perspective: 700 }}
            >
              <button
                type="button"
                aria-pressed={on}
                onClick={() => setCat(on ? null : c)}
                className={`group relative flex h-full w-full flex-col overflow-hidden rounded-3xl border p-4 text-left shadow-soft transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-1.5 hover:shadow-lift hover:transform-[rotateX(6deg)] ${
                  on ? "border-teal bg-teal text-white ring-4 ring-teal/15" : `border-line text-heading ${m.tone}`
                }`}
              >
                <Icon aria-hidden="true" className={`pointer-events-none absolute -bottom-4 -right-4 size-24 transition-transform duration-500 group-hover:rotate-12 group-hover:scale-110 ${on ? "text-white/10" : "text-teal/8"}`} />
                <span className={`grid size-11 place-items-center rounded-2xl shadow-soft transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:rotate-6 ${on ? "bg-white/15 text-sun" : "bg-white text-teal"}`}>
                  <Icon className="size-5.5" aria-hidden="true" />
                </span>
                <span className="mt-3 text-[15.5px] font-bold leading-snug">{tx(m.title, lang)}</span>
                <span className={`text-[12.5px] ${on ? "text-mint" : "text-muted"}`}>{tx(m.sub, lang)}</span>
                <span className={`mt-1.5 text-[13px] leading-snug ${on ? "text-white/85" : "text-ink/75"}`}>{tx(m.desc, lang)}</span>
                <span className={`mt-3 w-fit rounded-full px-2.5 py-0.5 text-[12.5px] font-bold ${on ? "bg-white text-teal" : "bg-white/80 text-teal"}`}>
                  {num(counts[c], lang)}
                  {tx(ui.cats.items, lang)}
                </span>
              </button>
            </motion.li>
          );
        })}
      </ul>
    </div>
  );
}

/* ------------------------------------------------------------ pathways */

const audiences: Audience[] = ["self", "family", "minor", "helper"];

export function Pathways({ audience, setAudience }: { audience: Audience | null; setAudience: (a: Audience | null) => void }) {
  const lang = useLang();
  return (
    <div className="mt-12 rounded-[28px] border border-line bg-white/70 p-5 shadow-soft sm:p-6">
      <SectionTitle id="path-title" title={tx(ui.path.title, lang)} sub={tx(ui.path.note, lang)} />
      <div role="radiogroup" aria-labelledby="path-title" className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {audiences.map((a) => {
          const m = audienceMeta[a];
          const Icon = resIcons[m.icon];
          const on = audience === a;
          return (
            <button
              key={a}
              type="button"
              role="radio"
              aria-checked={on}
              onClick={() => setAudience(on ? null : a)}
              className={`group relative flex min-h-16 items-center gap-3 rounded-2xl border-2 px-4 py-3 text-left text-[15px] font-bold transition-all duration-300 ${
                on ? "border-teal bg-teal text-white shadow-lift" : "border-line bg-white text-heading hover:-translate-y-0.5 hover:border-teal/40"
              }`}
            >
              <span className={`grid size-10 shrink-0 place-items-center rounded-xl transition-transform group-hover:scale-110 ${on ? "bg-white/15 text-sun" : "bg-mint text-teal"}`}>
                <Icon className="size-5" aria-hidden="true" />
              </span>
              {tx(m.title, lang)}
              {on && (
                <motion.span layoutId="path-check" className="ml-auto grid size-6 place-items-center rounded-full bg-sun text-teal-dark">
                  <Check className="size-4" aria-hidden="true" />
                </motion.span>
              )}
            </button>
          );
        })}
      </div>
      <AnimatePresence mode="wait">
        {audience && (
          <motion.p key={audience} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }} className="mt-4 rounded-2xl bg-sage px-4 py-3 text-[14.5px] font-medium text-teal-dark" aria-live="polite">
            {tx(audienceMeta[audience].text, lang)}
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ------------------------------------------------------------ featured */

export function ActionLink({ r, light }: { r: Resource; light?: boolean }) {
  const lang = useLang();
  if (!isPublishable(r)) return null;
  const base = `inline-flex min-h-12 items-center gap-2 rounded-full px-5 text-[15px] font-bold transition-transform hover:-translate-y-0.5`;
  if (r.phone)
    return (
      // a narrow card moves the whole number to the next line instead of splitting it
      <a href={`tel:${r.phone.replace(/[^\d+]/g, "")}`} className={`${base} flex-wrap gap-y-0 ${light ? "bg-white text-teal" : "bg-teal text-white hover:bg-teal-600"}`}>
        <Phone className="size-4.5" aria-hidden="true" />
        {tx(ui.results.call, lang)} <span className="whitespace-nowrap">{digits(r.phone, lang)}</span>
      </a>
    );
  const url = r.actionUrl ?? r.source?.url;
  if (!url) return null;
  return (
    <a href={url} target="_blank" rel="noopener noreferrer" className={`${base} ${light ? "bg-white text-teal" : "bg-teal text-white hover:bg-teal-600"}`}>
      <ExternalLink className="size-4.5" aria-hidden="true" />
      {tx(ui.results.open, lang)}
    </a>
  );
}

export function Featured({ items, onOpen }: { items: Resource[]; onOpen: (id: string) => void }) {
  const lang = useLang();
  if (!items.length) return null;
  const [hero, ...rest] = items;
  return (
    <div className="mt-12">
      <SectionTitle id="feat-title" title={tx(ui.featured.title, lang)} />
      <div className="mt-5 grid gap-4 lg:grid-cols-[1.3fr_1fr]">
        <motion.article
          layout
          transition={{ duration: 0.2 }}
          className="group relative overflow-hidden rounded-[28px] bg-linear-to-br from-teal to-teal-dark p-6 text-white shadow-lift sm:p-7"
        >
          <Image src="/illustrations/scenes/notice-board.webp" alt="" width={420} height={420} className="pointer-events-none absolute -bottom-10 -right-10 w-56 rotate-6 rounded-3xl opacity-25 transition-transform duration-700 group-hover:-rotate-2 group-hover:scale-105 sm:w-72" />
          <span className="rounded-full bg-white/15 px-3 py-1 text-[12.5px] font-semibold text-sun">{tx(ui.kinds[hero.kind], lang)}</span>
          <h3 className="mt-3 max-w-md text-[24px] font-bold leading-snug">{tx(hero.title, lang)}</h3>
          <p className="mt-2 max-w-md text-[15px] leading-relaxed text-white/85">{tx(hero.summary, lang)}</p>
          {hero.steps?.length ? (
            <ol className="relative mt-5 max-w-md space-y-2">
              {hero.steps.slice(0, 3).map((s, i) => (
                <motion.li key={s.en} initial={{ opacity: 0, x: -12 }} whileInView={{ opacity: 1, x: 0 }} transition={{ delay: 0.15 + i * 0.1 }} className="flex items-start gap-3 rounded-2xl bg-white/10 px-3 py-2.5 backdrop-blur-sm">
                  <span className="grid size-7 shrink-0 place-items-center rounded-full bg-sun text-[13px] font-bold text-teal-dark">{num(i + 1, lang)}</span>
                  <span className="text-[14.5px] leading-snug">{tx(s, lang)}</span>
                </motion.li>
              ))}
              {hero.safety?.[0] && <li className="pl-1 text-[13px] leading-snug text-mint">{tx(hero.safety[0], lang)}</li>}
            </ol>
          ) : null}
          <div className="relative mt-5 flex flex-wrap items-center gap-3">
            <ActionLink r={hero} light />
            <button type="button" onClick={() => onOpen(hero.id)} className="inline-flex min-h-12 items-center gap-1.5 rounded-full border border-white/40 px-4 text-[14.5px] font-semibold hover:bg-white/10">
              {tx(ui.results.details, lang)} <ArrowRight className="size-4" aria-hidden="true" />
            </button>
          </div>
          <div className="relative mt-4 rounded-2xl bg-white/95 px-3 py-1 [&>div]:mt-1.5 [&>div]:pb-1.5">
            <SourceChips item={hero} compact />
          </div>
          {/* who it's for + a calm reminder, kept clear of the illustration */}
          <div className="relative mt-5 space-y-3 sm:max-w-[55%]">
            {hero.forWhom && (
              <motion.div initial={{ opacity: 0, y: 10 }} whileInView={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="flex items-start gap-2.5 rounded-2xl border border-white/15 bg-white/10 p-3 backdrop-blur-sm">
                <span className="grid size-8 shrink-0 place-items-center rounded-xl bg-sun text-teal-dark">
                  <Users className="size-4" aria-hidden="true" />
                </span>
                <span>
                  <span className="block text-[12px] font-bold uppercase tracking-wide text-sun">{tx(ui.drawer.forWhom, lang)}</span>
                  <span className="block text-[14px] leading-snug text-white/90">{tx(hero.forWhom, lang)}</span>
                </span>
              </motion.div>
            )}
            <motion.p initial={{ opacity: 0, y: 10 }} whileInView={{ opacity: 1, y: 0 }} transition={{ delay: 0.35 }} className="flex items-start gap-2 text-[15px] font-semibold leading-snug text-mint">
              <HeartHandshake className="mt-0.5 size-5 shrink-0 text-sun" aria-hidden="true" />
              <RevealWords text={lang === "bn" ? "সাহায্য চাওয়া দুর্বলতা নয় — আপনার নিরাপত্তাই সবার আগে।" : "Asking for help is not weakness — your safety comes first."} inView />
            </motion.p>
          </div>
        </motion.article>
        <div className="grid gap-4">
          {rest.map((r, i) => (
            <motion.article
              key={r.id}
              layout
              transition={{ duration: 0.2 }}
              className={`group flex flex-col gap-2 rounded-3xl border border-line p-4 shadow-soft transition hover:-translate-y-1 hover:shadow-lift sm:flex-row sm:items-center ${["bg-peach", "bg-mint", "bg-sun/50"][i % 3]}`}
            >
              <div className="min-w-0 flex-1">
                <h3 className="text-[16px] font-bold leading-snug text-heading">{tx(r.title, lang)}</h3>
                <p className="mt-0.5 line-clamp-2 text-[13.5px] leading-snug text-ink/80">{tx(r.summary, lang)}</p>
                <SourceChips item={r} compact />
              </div>
              <div className="flex shrink-0 flex-wrap gap-2 sm:flex-col sm:items-end">
                <ActionLink r={r} />
                <button type="button" onClick={() => onOpen(r.id)} className="min-h-10 text-[13.5px] font-semibold text-teal underline-offset-2 hover:underline">
                  {tx(ui.results.details, lang)}
                </button>
              </div>
            </motion.article>
          ))}
        </div>
      </div>
    </div>
  );
}
