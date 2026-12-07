"use client";

import { ArrowRight, FilterX, Search, SearchX, ShieldCheck, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { StatusBadge, SourceChips } from "@/components/legal/shared";
import { searchSuggestions } from "@/lib/resources/search";
import type { Resource } from "@/lib/resources/types";
import { categoryMeta, ui } from "@/lib/resources/ui";
import { shownStatus } from "@/lib/legal/types";
import { ActionLink } from "./Overview";
import { Hl, resIcons, SectionTitle, tx, useLang } from "./shared";

type Props = {
  items: Resource[];
  query: string;
  filtered: boolean;
  onClear: () => void;
  onOpen: (id: string) => void;
  setQuery: (q: string) => void;
  recent: string[];
  commit: () => void;
};

export function Results({ items, query, filtered, onClear, onOpen, setQuery, recent, commit }: Props) {
  const lang = useLang();
  return (
    <section id="helplines" aria-labelledby="results-title" className="scroll-mt-32 pt-16">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <SectionTitle id="results-title" title={tx(ui.results.title, lang)} />
        <div className="flex items-center gap-2">
          <span className="rounded-full bg-sage px-3 py-1 text-[13px] font-bold text-teal-dark" aria-live="polite">
            {items.length.toLocaleString(lang === "bn" ? "bn-BD" : "en")}
            {tx(ui.results.count, lang)}
          </span>
          {filtered && (
            <button type="button" onClick={onClear} className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-teal/40 bg-white px-4 text-[14px] font-semibold text-teal hover:bg-sage">
              <FilterX className="size-4" aria-hidden="true" />
              {tx(ui.results.clearAll, lang)}
            </button>
          )}
        </div>
      </div>

      {/* private search — filters this list in the browser only */}
      <div className="mt-5 max-w-2xl">
        <label htmlFor="res-search" className="sr-only">{tx(ui.hero.searchLabel, lang)}</label>
        <div className="group rounded-[20px] bg-linear-to-r from-teal via-coral to-sun p-0.5 shadow-soft transition-shadow focus-within:shadow-lift">
          <div className="flex items-center gap-3 rounded-[18px] bg-white px-4">
            <Search className="size-5 shrink-0 text-teal transition-transform duration-300 group-focus-within:-rotate-12 group-focus-within:scale-110" aria-hidden="true" />
            <input
              id="res-search"
              type="search"
              autoComplete="off"
              spellCheck={false}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") commit();
                if (e.key === "Escape") setQuery("");
              }}
              onBlur={commit}
              placeholder={tx(ui.hero.search, lang)}
              className="min-h-12 w-full min-w-0 bg-transparent text-[15.5px] text-ink outline-none placeholder:text-muted/80"
            />
            {query && (
              <button type="button" onClick={() => setQuery("")} className="grid size-10 shrink-0 place-items-center rounded-full text-muted hover:bg-sage hover:text-teal" aria-label={tx(ui.hero.clear, lang)}>
                <X className="size-4.5" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          <span className="mr-1 flex items-center gap-1 text-[12.5px] text-muted">
            <ShieldCheck className="size-3.5 text-teal" aria-hidden="true" />
            {tx(ui.hero.private, lang)}
          </span>
          {(recent.length ? recent : searchSuggestions.map((x) => x[lang])).slice(0, 5).map((x) => (
            <button key={x} type="button" onClick={() => setQuery(x)} className="min-h-8 rounded-full border border-line bg-white px-2.5 text-[12.5px] font-semibold text-teal transition hover:-translate-y-0.5 hover:bg-sage">
              {x}
            </button>
          ))}
        </div>
      </div>

      {items.length === 0 ? (
        <div className="mt-6 rounded-3xl border border-dashed border-line bg-white p-8 text-center">
          <SearchX className="mx-auto size-10 text-coral" aria-hidden="true" />
          <p className="mt-3 text-[15px] text-muted">{tx(ui.results.none, lang)}</p>
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            {searchSuggestions.map((s) => (
              <button key={s.en} type="button" onClick={() => setQuery(s[lang])} className="min-h-10 rounded-full bg-sage px-3.5 text-[13.5px] font-semibold text-teal hover:bg-mint">
                {s[lang]}
              </button>
            ))}
          </div>
        </div>
      ) : (
        <motion.ul layout transition={{ duration: 0.2 }} className="mt-6 grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
          <AnimatePresence initial={false} mode="popLayout">
            {items.map((r) => {
              const Icon = resIcons[categoryMeta[r.cats[0]].icon];
              return (
                <motion.li
                  key={r.id}
                  id={`res-${r.id}`}
                  layout
                  initial={{ opacity: 0, scale: 0.97 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.97 }}
                  transition={{ duration: 0.2 }}
                  className="group flex flex-col rounded-3xl border border-line bg-white p-4 shadow-soft transition-shadow hover:shadow-lift"
                >
                  <div className="flex items-start gap-3">
                    <span className={`grid size-11 shrink-0 place-items-center rounded-2xl text-teal transition-transform duration-300 group-hover:-rotate-6 group-hover:scale-105 ${categoryMeta[r.cats[0]].tone === "bg-white" ? "bg-sage" : categoryMeta[r.cats[0]].tone}`}>
                      <Icon className="size-5.5" aria-hidden="true" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="rounded-full bg-cream-2 px-2 py-0.5 text-[11.5px] font-bold text-teal">{tx(ui.kinds[r.kind], lang)}</span>
                        <StatusBadge status={shownStatus(r)} />
                      </div>
                      <h3 className="mt-1.5 text-[16px] font-bold leading-snug text-heading">
                        <Hl text={tx(r.title, lang)} q={query} />
                      </h3>
                    </div>
                  </div>
                  <p className="mt-2 text-[14px] leading-relaxed text-ink/80">
                    <Hl text={tx(r.summary, lang)} q={query} />
                  </p>
                  <SourceChips item={r} compact />
                  <div className="mt-auto flex flex-wrap items-center gap-2 pt-4">
                    <ActionLink r={r} />
                    <button type="button" onClick={() => onOpen(r.id)} className="inline-flex min-h-12 items-center gap-1.5 rounded-full border border-line px-4 text-[14px] font-semibold text-teal hover:bg-sage">
                      {tx(ui.results.details, lang)}
                      <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                    </button>
                  </div>
                </motion.li>
              );
            })}
          </AnimatePresence>
        </motion.ul>
      )}
    </section>
  );
}
