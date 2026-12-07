"use client";

import { ArrowLeft, ArrowRight, Check, ClipboardCopy, FileSpreadsheet, FileText, Leaf, Plus, Trash2, TriangleAlert } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useState, useSyncExternalStore, type FormEvent } from "react";
import { tx, useLang, type Lang } from "@/components/resources/shared";
import { useReducedMotionSafe } from "@/hooks/useReducedMotionSafe";
import { placeLabels, trackerUi } from "@/lib/takedown/content";
import { exportNames, isNoReply, moveTicket, nextStage, prevStage, stages, toCsv, toText, type ExportLabels, type Stage, type Ticket } from "@/lib/takedown/tracker";
import { routes } from "@/lib/routes";
import { smoothScrollTo } from "@/lib/smoothScroll";
import { copyText, downloadText, Title, useTakedownData } from "./shared";

/* a clock that ticks once a minute — read through useSyncExternalStore so render stays pure */
const subscribeMinute = (cb: () => void) => {
  const id = window.setInterval(cb, 60_000);
  return () => clearInterval(id);
};
const minuteNow = () => Math.floor(Date.now() / 60_000) * 60_000;
const serverNow = () => 0;
const stamp = () => Date.now();

const colTone: Record<Stage, string> = { found: "bg-peach/60", reported: "bg-sun/40", removed: "bg-mint" };
const tilts = ["-1.2deg", "0.8deg", "-0.4deg", "1.4deg"];

function Leaves() {
  // one gentle burst; never loops
  const bits = [-60, -25, 15, 50, 80];
  return (
    <span aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-visible">
      {bits.map((dx, k) => (
        <motion.span
          key={k}
          className="absolute left-1/2 top-1/2 text-teal"
          initial={{ x: 0, y: 0, opacity: 1, rotate: 0, scale: 0.6 }}
          animate={{ x: dx, y: -50 - (k % 2) * 25, opacity: 0, rotate: dx * 2, scale: 1 }}
          transition={{ duration: 1.1, ease: "easeOut", delay: k * 0.04 }}
        >
          <Leaf className="size-4" fill="currentColor" />
        </motion.span>
      ))}
    </span>
  );
}

function Note({ t, lang, now, burst, onMove, onDelete }: { t: Ticket; lang: Lang; now: number; burst: boolean; onMove: (to: Stage) => void; onDelete: () => void }) {
  const reduce = useReducedMotionSafe();
  const next = nextStage(t.stage);
  const prev = prevStage(t.stage);
  const stale = now > 0 && isNoReply(t, now);
  const date = (ms: number | null) => (ms ? new Intl.DateTimeFormat(lang === "bn" ? "bn-BD" : "en-GB", { day: "numeric", month: "short" }).format(ms) : "");
  return (
    <motion.li
      layout={!reduce}
      initial={reduce ? false : { opacity: 0, y: 10, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.95 }}
      transition={{ duration: 0.25 }}
      className="relative rounded-xl border border-line bg-white p-3 pt-3.5 shadow-soft"
      style={{ rotate: reduce ? undefined : tilts[t.id % tilts.length] }}
    >
      <span aria-hidden="true" className="absolute -top-2 left-1/2 h-4 w-14 -translate-x-1/2 -rotate-2 rounded-sm bg-sun/80 shadow-sm" />
      {burst && !reduce && <Leaves />}
      <p className="text-[15px] font-bold leading-snug text-heading">{t.place}</p>
      {/* the link is plain text only — never fetched, previewed or turned into a link */}
      {t.link && <p className="mt-0.5 truncate font-mono text-[12px] text-muted" title={t.link}>{t.link}</p>}
      {t.note && <p className="mt-1 text-[13px] leading-snug text-ink/85">{t.note}</p>}
      <p className="mt-1 text-[11.5px] text-muted">
        {t.reportedAt ? `${tx(trackerUi.reportedOn, lang)}: ${date(t.reportedAt)}` : ""}
        {t.removedAt ? ` · ${tx(trackerUi.removedOn, lang)}: ${date(t.removedAt)}` : ""}
      </p>
      {stale && (
        <p data-still="true" className="mt-2 flex flex-wrap items-center gap-1.5 rounded-xl bg-sun/50 px-2.5 py-1.5 text-[12.5px] font-bold text-teal-dark">
          <TriangleAlert className="size-3.5" aria-hidden="true" />
          {tx(trackerUi.noReply, lang)}
          <a href="#not-removed" onClick={(e) => { e.preventDefault(); smoothScrollTo("#not-removed"); }} className="underline underline-offset-2">
            {tx(trackerUi.noReplyCta, lang)}
          </a>
        </p>
      )}
      <div className="mt-2.5 flex flex-wrap gap-1.5">
        {next && (
          <button type="button" onClick={() => onMove(next)} className="inline-flex min-h-10 items-center gap-1 rounded-full bg-teal px-3 text-[12.5px] font-bold text-white hover:bg-teal-600">
            {next === "reported" ? tx(trackerUi.toReported, lang) : tx(trackerUi.toRemoved, lang)}
            <ArrowRight className="size-3.5" aria-hidden="true" />
          </button>
        )}
        {prev && (
          <button type="button" onClick={() => onMove(prev)} className="inline-flex min-h-10 items-center gap-1 rounded-full border border-line px-2.5 text-[12.5px] font-semibold text-teal hover:bg-sage" aria-label={`${tx(trackerUi.back, lang)}: ${t.place}`}>
            <ArrowLeft className="size-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">{tx(trackerUi.back, lang)}</span>
          </button>
        )}
        <button type="button" onClick={onDelete} className="ml-auto grid size-10 place-items-center rounded-full text-muted hover:bg-peach hover:text-teal-dark" aria-label={`${tx(trackerUi.remove, lang)}: ${t.place}`}>
          <Trash2 className="size-4" aria-hidden="true" />
        </button>
      </div>
    </motion.li>
  );
}

let seq = 0;

/** Memory-only report tracker with button-based moves (no dragging needed). */
export function Tracker() {
  const lang = useLang();
  const { platforms } = useTakedownData();
  const now = useSyncExternalStore(subscribeMinute, minuteNow, serverNow);
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [place, setPlace] = useState("");
  const [link, setLink] = useState("");
  const [note, setNote] = useState("");
  const [burst, setBurst] = useState<number | null>(null);
  const [drafted, setDrafted] = useState(false);
  const [announce, setAnnounce] = useState("");

  const placeOptions = [...platforms.map((p) => tx(p.name, lang)), tx(placeLabels.google, lang), tx(placeLabels.website, lang)];

  const add = (e: FormEvent) => {
    e.preventDefault();
    const p = place.trim();
    if (!p) return;
    const t = stamp();
    setTickets((list) => [...list, { id: ++seq, place: p, link: link.trim(), note: note.trim(), stage: "found", createdAt: t, reportedAt: null, removedAt: null }]);
    setLink("");
    setNote("");
  };
  const move = (id: number, to: Stage) => {
    const t = stamp();
    setTickets((list) => list.map((x) => (x.id === id ? moveTicket(x, to, t) : x)));
    if (to === "removed") {
      setBurst(id);
      setAnnounce(tx(trackerUi.celebrate, lang));
      setTimeout(() => setBurst((b) => (b === id ? null : b)), 1400);
    } else setAnnounce(tx(trackerUi.stages[to], lang));
  };
  const del = (id: number) => setTickets((list) => list.filter((x) => x.id !== id));

  const labels: ExportLabels = {
    place: tx(trackerUi.place, lang),
    link: tx(trackerUi.link, lang),
    note: tx(trackerUi.note, lang),
    stage: lang === "bn" ? "অবস্থা" : "Status",
    reported: tx(trackerUi.reportedOn, lang),
    removed: tx(trackerUi.removedOn, lang),
    stageNames: { found: tx(trackerUi.stages.found, lang), reported: tx(trackerUi.stages.reported, lang), removed: tx(trackerUi.stages.removed, lang) },
  };
  const textOut = () => toText(tickets, labels, tx(trackerUi.exportTitle, lang));

  const input = "min-h-10 w-full rounded-2xl border border-line bg-white px-3.5 text-[14.5px] text-ink outline-none focus:border-teal";

  return (
    <section aria-labelledby="tracker-title" className="mx-auto max-w-6xl px-4 py-6 sm:py-8 sm:px-6">
      <Title id="tracker-title" eyebrow={tx(trackerUi.eyebrow, lang)} title={tx(trackerUi.title, lang)} sub={tx(trackerUi.sub, lang)} />
      <noscript>
        <p className="mt-4 rounded-2xl border border-sun bg-sun/35 px-4 py-3 text-[14px] text-teal-dark">{tx(trackerUi.noJs, lang)}</p>
      </noscript>

      <form onSubmit={add} className="mt-4 grid gap-3 rounded-3xl border border-line bg-white p-4 shadow-soft sm:grid-cols-[1fr_1.2fr_1fr_auto] sm:items-end sm:p-5">
        <div>
          <label htmlFor="tk-place" className="mb-1 block text-[13px] font-bold text-heading">{tx(trackerUi.place, lang)}</label>
          <input id="tk-place" list="tk-places" value={place} onChange={(e) => setPlace(e.target.value)} placeholder={tx(trackerUi.placeHint, lang)} autoComplete="off" className={input} required />
          <datalist id="tk-places">
            {placeOptions.map((o) => (
              <option key={o} value={o} />
            ))}
          </datalist>
        </div>
        <div>
          <label htmlFor="tk-link" className="mb-1 block text-[13px] font-bold text-heading">{tx(trackerUi.link, lang)}</label>
          <input id="tk-link" type="text" inputMode="url" value={link} onChange={(e) => setLink(e.target.value)} placeholder={tx(trackerUi.linkHint, lang)} autoComplete="off" spellCheck={false} className={input} />
        </div>
        <div>
          <label htmlFor="tk-note" className="mb-1 block text-[13px] font-bold text-heading">{tx(trackerUi.note, lang)}</label>
          <input id="tk-note" value={note} onChange={(e) => setNote(e.target.value)} autoComplete="off" className={input} />
        </div>
        <button type="submit" className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-full bg-teal px-5 text-[14px] font-bold text-white hover:bg-teal-600">
          <Plus className="size-4" aria-hidden="true" />
          {tx(trackerUi.add, lang)}
        </button>
      </form>

      <p className="sr-only" aria-live="polite">{announce}</p>

      <div className="mt-4 grid gap-2.5 md:grid-cols-3 md:gap-4">
        {stages.map((s) => {
          const list = tickets.filter((t) => t.stage === s);
          return (
            <div key={s} className={`rounded-2xl p-3 ${colTone[s]}`}>
              <h3 className="flex items-center justify-between px-1 text-[15px] font-bold text-heading">
                {tx(trackerUi.stages[s], lang)}
                <span className="grid min-w-7 place-items-center rounded-full bg-white px-2 text-[12.5px] text-teal">{list.length.toLocaleString(lang === "bn" ? "bn-BD" : "en")}</span>
              </h3>
              <ul className="mt-2 min-h-12 space-y-2.5 md:min-h-20">
                <AnimatePresence initial={false}>
                  {list.map((t) => (
                    <Note key={t.id} t={t} lang={lang} now={now} burst={burst === t.id} onMove={(to) => move(t.id, to)} onDelete={() => del(t.id)} />
                  ))}
                </AnimatePresence>
                {list.length === 0 && <li className="rounded-2xl border-2 border-dashed border-white/80 px-3 py-2.5 text-center text-[12.5px] md:py-4 text-muted">{tx(trackerUi.empty, lang)}</li>}
              </ul>
            </div>
          );
        })}
      </div>

      {tickets.length > 0 && (
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => downloadText(exportNames.csv, toCsv(tickets, labels), "text/csv")} className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-teal/30 bg-white px-4 text-[13.5px] font-bold text-teal hover:bg-mint">
            <FileSpreadsheet className="size-4" aria-hidden="true" />
            {tx(trackerUi.csv, lang)}
          </button>
          <button type="button" onClick={() => downloadText(exportNames.txt, textOut())} className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-teal/30 bg-white px-4 text-[13.5px] font-bold text-teal hover:bg-mint">
            <FileText className="size-4" aria-hidden="true" />
            {tx(trackerUi.txt, lang)}
          </button>
          <button
            type="button"
            onClick={async () => {
              if (await copyText(textOut())) setDrafted(true);
            }}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-teal px-4 text-[13.5px] font-bold text-white hover:bg-teal-600"
          >
            {drafted ? <Check className="size-4" aria-hidden="true" /> : <ClipboardCopy className="size-4" aria-hidden="true" />}
            {tx(trackerUi.draft, lang)}
          </button>
          <button type="button" onClick={() => { setTickets([]); setDrafted(false); }} className="inline-flex min-h-11 items-center gap-1.5 rounded-full px-3 text-[13.5px] font-semibold text-muted hover:bg-peach hover:text-teal-dark">
            <Trash2 className="size-4" aria-hidden="true" />
            {tx(trackerUi.clear, lang)}
          </button>
          {drafted && (
            <p className="flex w-full flex-wrap items-center gap-2 text-[13.5px] font-semibold text-teal-dark" aria-live="polite">
              {tx(trackerUi.draftDone, lang)}
              <Link href={`${routes.legal}#draft-title`} className="inline-flex min-h-10 items-center gap-1 rounded-full bg-mint px-3 text-teal hover:bg-teal hover:text-white">
                {tx(trackerUi.openDraft, lang)}
                <ArrowRight className="size-3.5" aria-hidden="true" />
              </Link>
            </p>
          )}
        </div>
      )}
    </section>
  );
}
