"use client";

import {
  Ban, BellRing, CalendarClock, Camera, ChevronDown, Eye, Fingerprint, FolderLock, HandCoins, Hash, ImageOff, KeyRound, Link2, MapPin,
  MessageSquareLock, MessageSquareWarning, PhoneIncoming, Receipt, ShieldQuestion, UserX, Users, type LucideIcon,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { ResourceMini } from "@/components/chat/data";
import { SourceChips } from "@/components/legal/shared";
import { tx, useLang } from "@/components/resources/shared";
import { catMeta, evidenceCats, evidenceItems, why, type EvidenceCat } from "@/lib/evidence/content";
import { eui } from "@/lib/evidence/ui";
import type { Resource } from "@/lib/resources/types";
import { DrawCheck } from "./Art";

export const evIcons: Record<string, LucideIcon> = {
  Camera, Link: Link2, MessageSquareLock, FolderLock, CalendarClock, Fingerprint, UserX, Users, Ban, BellRing, Hash, Receipt, PhoneIncoming, MapPin,
  MessageSquareWarning, ImageOff, KeyRound, HandCoins, Eye,
};

const num = (n: number, lang: "bn" | "en") => n.toLocaleString(lang === "bn" ? "bn-BD" : "en");

type Props = {
  ticked: string[];
  toggle: (id: string) => void;
  byId: (id: string) => Resource | undefined;
  age: "under18" | "adult" | "skip" | null;
  setAge: (a: "under18" | "adult" | "skip") => void;
};

/** Step 1 — what to keep. Nothing is mandatory; categories only filter the list. */
export function Collect({ ticked, toggle, byId, age, setAge }: Props) {
  const lang = useLang();
  const [cat, setCat] = useState<EvidenceCat | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [whyOpen, setWhyOpen] = useState(false);
  const guide = byId("guide-evidence");
  // all cards always stay in place; a filter only dims the ones it doesn't match (no layout jump)
  const list = evidenceItems;
  const doneIn = (c: EvidenceCat) => evidenceItems.filter((i) => i.cats.includes(c) && ticked.includes(i.id)).length;
  const totalIn = (c: EvidenceCat) => evidenceItems.filter((i) => i.cats.includes(c)).length;

  return (
    <div>
      {/* category filters with a small completion indicator each */}
      <div className="flex flex-wrap gap-1.5 xl:flex-nowrap xl:max-[1399px]:gap-1" role="radiogroup" aria-label={tx(eui.collectTitle, lang)}>
        <button type="button" role="radio" aria-checked={cat === null} onClick={() => setCat(null)} className={`min-h-10 shrink-0 rounded-full px-3.5 text-[12.5px] font-semibold transition xl:max-[1399px]:px-2.5 xl:max-[1399px]:text-[11.5px] ${cat === null ? "bg-teal text-white shadow-soft" : "border border-line bg-white text-teal hover:bg-sage"}`}>
          {tx(eui.allCats, lang)}
        </button>
        {evidenceCats.map((c) => {
          const Icon = evIcons[catMeta[c].icon];
          const on = cat === c;
          const d = doneIn(c);
          const t = totalIn(c);
          return (
            <button key={c} type="button" role="radio" aria-checked={on} onClick={() => setCat(on ? null : c)} className={`inline-flex min-h-10 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 text-[12.5px] font-semibold transition xl:max-[1399px]:gap-1 xl:max-[1399px]:px-2 xl:max-[1399px]:text-[11.5px] ${on ? "bg-teal text-white shadow-soft" : "border border-line bg-white text-teal hover:bg-sage"}`}>
              <Icon className="size-3.5 xl:max-[1399px]:hidden" aria-hidden="true" />
              {tx(catMeta[c].title, lang)}
              <span className={`relative grid size-5 place-items-center rounded-full text-[9.5px] font-bold ${on ? "bg-white/20" : "bg-sage"}`} title={`${num(d, lang)}/${num(t, lang)}`}>
                <svg viewBox="0 0 24 24" className="absolute inset-0 -rotate-90" aria-hidden="true">
                  <circle cx="12" cy="12" r="10" fill="none" strokeWidth="2.5" className={on ? "stroke-white/30" : "stroke-white"} />
                  <circle cx="12" cy="12" r="10" fill="none" strokeWidth="2.5" strokeLinecap="round" className={on ? "stroke-sun" : "stroke-teal"} strokeDasharray={62.8} strokeDashoffset={62.8 * (1 - (t ? d / t : 0))} style={{ transition: "stroke-dashoffset .5s" }} />
                </svg>
                <span className="relative">{num(d, lang)}</span>
              </span>
            </button>
          );
        })}
      </div>

      <ul className="mt-3 grid gap-2 md:grid-cols-2">
          {list.map((it, i) => {
            const Icon = evIcons[it.icon] ?? Camera;
            const on = ticked.includes(it.id);
            const expanded = open === it.id;
            return (
              <motion.li
                key={it.id}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: !cat || it.cats.includes(cat) ? 1 : 0.38, y: 0 }}
                transition={{ duration: 0.3, delay: Math.min(i, 6) * 0.03 }}
                className={`group flex flex-col rounded-2xl border p-3 transition-[box-shadow,border-color,background-color,translate] duration-300 hover:-translate-y-0.5 hover:shadow-lift ${on ? "border-teal/40 bg-mint/70" : "border-line bg-white shadow-soft"} ${cat && it.cats.includes(cat) ? "ring-2 ring-teal/25" : ""}`}
              >
                <label className="flex cursor-pointer items-start gap-3">
                  <input type="checkbox" className="peer sr-only" checked={on} onChange={() => toggle(it.id)} />
                  <span className={`grid size-9 shrink-0 place-items-center rounded-xl transition-colors duration-300 ${on ? "bg-teal text-white" : "bg-mint text-teal"} peer-focus-visible:ring-2 peer-focus-visible:ring-teal`}>
                    <Icon className="size-4" aria-hidden="true" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[14px] font-bold leading-snug text-heading">{tx(it.title, lang)}</span>
                    <span className="mt-0.5 block text-[12.5px] leading-snug text-ink/75">{tx(it.line, lang)}</span>
                  </span>
                  <DrawCheck checked={on} />
                </label>
                <button type="button" onClick={() => setOpen(expanded ? null : it.id)} aria-expanded={expanded} className="mt-1 inline-flex min-h-9 w-fit items-center gap-1 rounded-full px-2 text-[12px] font-semibold text-teal hover:bg-sage">
                  <ChevronDown className={`size-4 transition-transform duration-300 ${expanded ? "rotate-180" : ""}`} aria-hidden="true" />
                  {tx(eui.how, lang)}
                </button>
                <AnimatePresence initial={false}>
                  {expanded && (
                    <motion.ul initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.25 }} className="overflow-hidden">
                      {it.how.map((h) => (
                        <li key={h.en} className="mt-1.5 flex gap-2 rounded-xl bg-cream-2 px-3 py-2 text-[13px] leading-snug text-ink">
                          <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-coral" aria-hidden="true" />
                          {tx(h, lang)}
                        </li>
                      ))}
                    </motion.ul>
                  )}
                </AnimatePresence>
                <div className="mt-auto pt-1">
                  {it.src && guide ? (
                    <SourceChips item={guide} compact />
                  ) : (
                    <p className="mt-1.5 inline-flex rounded-full bg-sage px-2.5 py-0.5 text-[11px] font-semibold text-teal-dark">{tx(eui.teamAdvice, lang)}</p>
                  )}
                </div>
              </motion.li>
            );
          })}
      </ul>

      {/* intimate images: strict age routing, never mixed */}
      {(cat === "intimate" || ticked.includes("noForward")) && (
        <div className="mt-3 rounded-2xl border border-coral/30 bg-peach p-3">
          <p className="flex items-center gap-2 text-[15px] font-bold text-heading">
            <ShieldQuestion className="size-5 text-coral" aria-hidden="true" />
            {tx(eui.ageQ, lang)}
          </p>
          <div className="mt-3 flex flex-wrap gap-2" role="radiogroup" aria-label={tx(eui.ageQ, lang)}>
            {(["under18", "adult", "skip"] as const).map((a) => (
              <button key={a} type="button" role="radio" aria-checked={age === a} onClick={() => setAge(a)} className={`min-h-11 rounded-full px-4 text-[13.5px] font-semibold transition ${age === a ? "bg-teal text-white" : "border border-line bg-white text-teal hover:bg-sage"}`}>
                {tx(a === "under18" ? eui.ageYes : a === "adult" ? eui.ageNo : eui.ageSkip, lang)}
              </button>
            ))}
          </div>
          <AnimatePresence mode="wait">
            {age && (
              <motion.div key={age} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mt-3 grid gap-2">
                {age === "under18" && (
                  <>
                    <p className="rounded-2xl bg-white px-3 py-2 text-[13.5px] font-semibold text-teal-dark">{tx(eui.minorNote, lang)}</p>
                    {byId("takeitdown") && <ResourceMini r={byId("takeitdown")!} />}
                    {byId("childprot") && <ResourceMini r={byId("childprot")!} />}
                  </>
                )}
                {age === "adult" && byId("stopncii") && <ResourceMini r={byId("stopncii")!} />}
                {age === "skip" && (
                  <>
                    <p className="rounded-2xl bg-white px-3 py-2 text-[13.5px] text-teal-dark">{tx(eui.ageUnknown, lang)}</p>
                    {byId("helpline109") && <ResourceMini r={byId("helpline109")!} />}
                  </>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}

      <div className="mt-3 rounded-2xl border border-line bg-white px-3 py-1.5">
        <button type="button" onClick={() => setWhyOpen((v) => !v)} aria-expanded={whyOpen} className="flex min-h-11 w-full items-center justify-between gap-2 text-left text-[15px] font-bold text-heading">
          {tx(eui.whyTitle, lang)}
          <ChevronDown className={`size-5 text-teal transition-transform duration-300 ${whyOpen ? "rotate-180" : ""}`} aria-hidden="true" />
        </button>
        <AnimatePresence initial={false}>
          {whyOpen && (
            <motion.p initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden text-[14px] leading-relaxed text-ink/80">
              {tx(why, lang)}
            </motion.p>
          )}
        </AnimatePresence>
      </div>
      {!ticked.length && <p className="mt-3 text-[13px] text-muted">{tx(eui.noneTicked, lang)}</p>}
    </div>
  );
}
