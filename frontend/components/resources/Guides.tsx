"use client";

import { Bookmark, BookmarkCheck, BookOpen, Layers, MessageCircleHeart, Printer } from "lucide-react";
import { motion } from "motion/react";
import Link from "next/link";
import { formatDate, SourceChips } from "@/components/legal/shared";
import { isPublishable } from "@/lib/legal/types";
import { routes } from "@/lib/routes";
import type { Collection, Resource } from "@/lib/resources/types";
import { audienceMeta, categoryMeta, ui } from "@/lib/resources/ui";
import { SceneBanner } from "./Scenes";
import { resIcons, SectionTitle, tx, useLang } from "./shared";

type Props = {
  guides: Resource[];
  all: Resource[];
  collections: Collection[];
  saved: string[];
  toggleSave: (id: string) => void;
  onOpen: (id: string, print?: boolean) => void;
};

export function Guides({ guides, all, collections, saved, toggleSave, onOpen }: Props) {
  const lang = useLang();
  const byId = (id: string) => all.find((r) => r.id === id);
  const live = collections
    .map((c) => ({ ...c, res: c.items.map(byId).filter((r): r is Resource => !!r && isPublishable(r)) }))
    .filter((c) => c.res.length > 0);

  return (
    <section id="guides" aria-labelledby="guides-title" className="scroll-mt-32 pt-16">
      <SectionTitle id="guides-title" title={tx(ui.guides.title, lang)} />
      <SceneBanner kind="guides" />

      {saved.length > 0 && (
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="mt-4 flex flex-wrap items-center gap-2 rounded-2xl bg-sun/40 px-4 py-3">
          <BookmarkCheck className="size-4.5 text-teal" aria-hidden="true" />
          <span className="text-[13.5px] font-bold text-teal-dark">{tx(ui.guides.savedList, lang)}:</span>
          {saved.map((id) => {
            const g = byId(id);
            return g ? (
              <button key={id} type="button" onClick={() => onOpen(id)} className="min-h-9 rounded-full bg-white px-3 text-[13px] font-semibold text-teal shadow-soft hover:bg-sage">
                {tx(g.title, lang)}
              </button>
            ) : null;
          })}
        </motion.div>
      )}

      <ul className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {guides.map((g, i) => {
          const Icon = resIcons[categoryMeta[g.cats[0]].icon];
          const isSaved = saved.includes(g.id);
          return (
            <motion.li
              key={g.id}
              initial={{ opacity: 0, y: 24, rotateX: -10 }}
              whileInView={{ opacity: 1, y: 0, rotateX: 0 }}
              viewport={{ once: true, margin: "0px 0px -40px 0px" }}
              transition={{ duration: 0.45, delay: (i % 3) * 0.06 }}
              style={{ transformPerspective: 900 }}
              className="group relative flex flex-col overflow-hidden rounded-3xl border border-line bg-white shadow-soft transition-shadow duration-300 hover:shadow-lift"
            >
              {/* book-spine accent */}
              <span aria-hidden="true" className={`absolute inset-y-0 left-0 w-2 ${["bg-teal", "bg-coral", "bg-sun"][i % 3]}`} />
              <div className="flex flex-1 flex-col p-4 pl-6">
                <div className="flex items-start justify-between gap-2">
                  <span className="grid size-11 place-items-center rounded-2xl bg-mint text-teal transition-transform duration-500 group-hover:rotate-[-8deg] group-hover:scale-110">
                    <Icon className="size-5.5" aria-hidden="true" />
                  </span>
                  <button
                    type="button"
                    onClick={() => toggleSave(g.id)}
                    aria-pressed={isSaved}
                    className={`inline-flex min-h-10 items-center gap-1 rounded-full px-3 text-[12.5px] font-semibold transition ${isSaved ? "bg-teal text-white" : "bg-sage text-teal hover:bg-mint"}`}
                  >
                    {isSaved ? <BookmarkCheck className="size-4" aria-hidden="true" /> : <Bookmark className="size-4" aria-hidden="true" />}
                    {tx(isSaved ? ui.guides.saved : ui.guides.save, lang)}
                  </button>
                </div>
                <h3 className="mt-3 text-[16.5px] font-bold leading-snug text-heading">{tx(g.title, lang)}</h3>
                <p className="mt-1 text-[14px] leading-relaxed text-ink/80">{tx(g.summary, lang)}</p>
                <div className="mt-2 flex flex-wrap gap-1.5 text-[11.5px] font-semibold">
                  {(g.audience ?? []).map((a) => (
                    <span key={a} className="rounded-full bg-peach px-2 py-0.5 text-teal-dark">{tx(audienceMeta[a].title, lang)}</span>
                  ))}
                  {g.readingMin ? <span className="rounded-full bg-cream-2 px-2 py-0.5 text-teal">{g.readingMin} {tx(ui.guides.min, lang)}</span> : null}
                </div>
                <SourceChips item={g} compact />
                <div className="mt-auto flex flex-wrap gap-2 pt-4">
                  <button type="button" onClick={() => onOpen(g.id)} className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-teal px-4 text-[14px] font-bold text-white hover:bg-teal-600">
                    <BookOpen className="size-4" aria-hidden="true" />
                    {tx(ui.guides.open, lang)}
                  </button>
                  <button type="button" onClick={() => onOpen(g.id, true)} className="grid size-11 place-items-center rounded-full border border-line text-teal hover:bg-sage" aria-label={tx(ui.drawer.print, lang)} title={tx(ui.drawer.print, lang)}>
                    <Printer className="size-4.5" aria-hidden="true" />
                  </button>
                  <Link href={routes.assistant} className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-teal/40 px-3.5 text-[13.5px] font-semibold text-teal hover:bg-sage">
                    <MessageCircleHeart className="size-4" aria-hidden="true" />
                    {tx(ui.guides.bondhu, lang)}
                  </Link>
                </div>
              </div>
            </motion.li>
          );
        })}
      </ul>

      {live.length > 0 && (
        <div className="mt-12">
          <h3 className="flex items-center gap-2 text-[20px] font-bold text-heading">
            <Layers className="size-5 text-teal" aria-hidden="true" />
            {tx(ui.guides.collections, lang)}
          </h3>
          <ul className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {live.map((c, i) => {
              const last = c.res.map((r) => r.checkedOn ?? "").sort().pop() ?? "";
              return (
                <li key={c.id} className="group relative pt-3">
                  {/* stacked-paper 3D effect */}
                  <span aria-hidden="true" className="absolute inset-x-4 top-0 h-6 rounded-t-2xl bg-mint transition-transform duration-300 group-hover:-translate-y-1.5" />
                  <span aria-hidden="true" className="absolute inset-x-2 top-1.5 h-6 rounded-t-2xl bg-sage transition-transform duration-300 group-hover:-translate-y-0.5" />
                  <div className={`relative h-full rounded-3xl border border-line p-4 shadow-soft transition duration-300 group-hover:-translate-y-1 group-hover:shadow-lift ${["bg-white", "bg-peach", "bg-cream-2"][i % 3]}`}>
                    <div className="flex items-start justify-between gap-2">
                      <h4 className="text-[16px] font-bold leading-snug text-heading">{tx(c.title, lang)}</h4>
                      <span className="shrink-0 rounded-full bg-teal px-2.5 py-0.5 text-[12px] font-bold text-white">
                        {c.res.length.toLocaleString(lang === "bn" ? "bn-BD" : "en")}
                        {tx(ui.guides.items, lang)}
                      </span>
                    </div>
                    <p className="text-[13.5px] text-muted">{tx(c.desc, lang)}</p>
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {c.res.map((r) => (
                        <button key={r.id} type="button" onClick={() => onOpen(r.id)} className="min-h-9 rounded-full border border-line bg-white px-3 text-[12.5px] font-semibold text-teal transition hover:-translate-y-0.5 hover:border-teal/40">
                          {tx(r.title, lang)}
                        </button>
                      ))}
                    </div>
                    {last && <p className="mt-3 text-[12px] text-muted">{tx(ui.checklists.checked, lang)}: {formatDate(last, lang)}</p>}
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </section>
  );
}
