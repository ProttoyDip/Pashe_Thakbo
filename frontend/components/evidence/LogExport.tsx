"use client";

import { CalendarDays, Check, FileArchive, FileText, Fingerprint, LayoutList, ListChecks, NotebookPen, Pencil, Plus, Printer, Table2, Trash2 } from "lucide-react";
import { AnimatePresence } from "motion/react";
import { motion } from "@/lib/reveal";
import { useRef, useState, useSyncExternalStore } from "react";
import { Sheet } from "@/components/chat/Overlays";
import { printArea, tx, useLang } from "@/components/resources/shared";
import { labels, platforms } from "@/lib/evidence/content";
import { byDate, toCsv, toText, type LogEntry } from "@/lib/evidence/log";
import { eui } from "@/lib/evidence/ui";
import { makeZip, safeNames } from "@/lib/evidence/zip";
import type { FileRec } from "./Files";

const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
const noSub = () => () => {};
const num = (n: number, lang: "bn" | "en") => n.toLocaleString(lang === "bn" ? "bn-BD" : "en");
const showDate = (iso: string, lang: "bn" | "en") => {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, (m || 1) - 1, d || 1).toLocaleDateString(lang === "bn" ? "bn-BD" : "en-GB", { day: "numeric", month: "short", year: "numeric" });
};
const field = "min-h-12 w-full rounded-2xl border border-line bg-cream-2 px-3 text-[14.5px] text-ink outline-none transition focus:border-teal focus:bg-white";

/* ------------------------------------------------------------------ log */

type LogProps = {
  entries: LogEntry[];
  fileCount: number;
  tickCount: number;
  onAdd: (e: Omit<LogEntry, "id">) => void;
  onUpdate: (id: string, patch: Partial<LogEntry>) => void;
  onRemove: (id: string) => void;
};

export function EvidenceLog({ entries, fileCount, tickCount, onAdd, onUpdate, onRemove }: LogProps) {
  const lang = useLang();
  const [date, setDate] = useState("");
  // today's date is read on the client only (never during server prerender)
  const maxDate = useSyncExternalStore(noSub, today, () => undefined);
  const [platform, setPlatform] = useState("");
  const [label, setLabel] = useState("");
  const [note, setNote] = useState("");
  const [view, setView] = useState<"timeline" | "table">("timeline");
  const [pf, setPf] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState({ note: "", label: "" });

  const shown = [...entries].sort(byDate).filter((e) => (!pf || e.platform === pf) && (!from || e.date >= from) && (!to || e.date <= to));
  const stat = (Icon: typeof Fingerprint, n: number, t: string, tone: string) => (
    <div className={`flex items-center gap-2.5 rounded-2xl p-2.5 ${tone}`}>
      <span className="grid size-8 place-items-center rounded-lg bg-white text-teal shadow-soft">
        <Icon className="size-4" aria-hidden="true" />
      </span>
      <span>
        <span className="block text-[17px] font-bold leading-none text-heading">{num(n, lang)}</span>
        <span className="text-[12px] text-muted">{t}</span>
      </span>
    </div>
  );

  return (
    <div className="space-y-3">
      <div className="grid gap-2 sm:grid-cols-3">
        {stat(NotebookPen, entries.length, tx(eui.entries, lang), "bg-mint")}
        {stat(Fingerprint, fileCount, tx(eui.files, lang), "bg-sun/50")}
        {stat(ListChecks, tickCount, tx(eui.checked, lang), "bg-peach")}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!note.trim() && !label && !platform) return;
          onAdd({ kind: "note", date: date || today(), platform, label, note: note.trim() });
          setNote("");
        }}
        className="grid gap-2.5 rounded-2xl border border-line bg-white p-3 shadow-soft sm:grid-cols-3"
      >
        <label className="text-[12.5px] font-semibold text-teal-dark">
          {tx(eui.date, lang)}
          <input type="date" value={date} max={maxDate} onChange={(e) => setDate(e.target.value)} className={`${field} mt-1`} />
        </label>
        <label className="text-[12.5px] font-semibold text-teal-dark">
          {tx(eui.platform, lang)}
          <select value={platform} onChange={(e) => setPlatform(e.target.value)} className={`${field} mt-1`}>
            <option value="">—</option>
            {platforms.map((p) => (
              <option key={p.en} value={tx(p, lang)}>{tx(p, lang)}</option>
            ))}
          </select>
        </label>
        <label className="text-[12.5px] font-semibold text-teal-dark">
          {tx(eui.label, lang)}
          <select value={label} onChange={(e) => setLabel(e.target.value)} className={`${field} mt-1`}>
            <option value="">—</option>
            {labels.map((p) => (
              <option key={p.en} value={tx(p, lang)}>{tx(p, lang)}</option>
            ))}
          </select>
        </label>
        <label className="text-[12.5px] font-semibold text-teal-dark sm:col-span-3">
          {tx(eui.note, lang)}
          <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2} placeholder={tx(eui.notePh, lang)} className={`${field} mt-1 py-2.5`} />
        </label>
        <div className="sm:col-span-3">
          <button type="submit" className="inline-flex min-h-12 items-center gap-2 rounded-full bg-teal px-5 text-[14.5px] font-bold text-white transition hover:-translate-y-0.5 hover:bg-teal-600">
            <Plus className="size-4.5" aria-hidden="true" />
            {tx(eui.add, lang)}
          </button>
        </div>
      </form>

      {entries.length > 0 && (
        <div className="flex flex-wrap items-end gap-2">
          <label className="text-[12px] font-semibold text-teal-dark">
            {tx(eui.platform, lang)}
            <select value={pf} onChange={(e) => setPf(e.target.value)} className="mt-1 block min-h-11 rounded-xl border border-line bg-white px-2 text-[13.5px]">
              <option value="">{tx(eui.filterAll, lang)}</option>
              {[...new Set(entries.map((e) => e.platform).filter(Boolean))].map((p) => (
                <option key={p} value={p}>{p}</option>
              ))}
            </select>
          </label>
          <label className="text-[12px] font-semibold text-teal-dark">
            {tx(eui.from, lang)}
            <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="mt-1 block min-h-11 rounded-xl border border-line bg-white px-2 text-[13.5px]" />
          </label>
          <label className="text-[12px] font-semibold text-teal-dark">
            {tx(eui.to, lang)}
            <input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="mt-1 block min-h-11 rounded-xl border border-line bg-white px-2 text-[13.5px]" />
          </label>
          <div className="ml-auto hidden rounded-full border border-line bg-white p-1 md:flex" role="radiogroup" aria-label={tx(eui.timeline, lang)}>
            {(["timeline", "table"] as const).map((v) => (
              <button key={v} type="button" role="radio" aria-checked={view === v} onClick={() => setView(v)} className={`inline-flex min-h-10 items-center gap-1.5 rounded-full px-3 text-[13px] font-semibold ${view === v ? "bg-teal text-white" : "text-teal"}`}>
                {v === "timeline" ? <LayoutList className="size-4" aria-hidden="true" /> : <Table2 className="size-4" aria-hidden="true" />}
                {tx(v === "timeline" ? eui.timeline : eui.table, lang)}
              </button>
            ))}
          </div>
        </div>
      )}

      {entries.length === 0 ? (
        <div className="flex items-center gap-3 rounded-2xl border border-dashed border-line bg-white/70 p-3">
          <span className="grid size-14 place-items-center rounded-2xl bg-sage text-teal">
            <CalendarDays className="size-6" aria-hidden="true" />
          </span>
          <p className="text-[13.5px] text-muted">{tx(eui.noEntries, lang)}</p>
        </div>
      ) : shown.length === 0 ? (
        <p className="rounded-2xl bg-cream-2 p-3 text-[13.5px] text-muted">{tx(eui.noMatch, lang)}</p>
      ) : view === "table" ? (
        <div className="hidden overflow-hidden rounded-3xl border border-line bg-white md:block">
          <table className="w-full table-fixed break-words text-left text-[13.5px]">
            <thead className="bg-sage text-[12.5px] text-teal-dark">
              <tr>
                <th className="px-3 py-2">{tx(eui.date, lang)}</th>
                <th className="px-3 py-2">{tx(eui.platform, lang)}</th>
                <th className="px-3 py-2">{tx(eui.label, lang)}</th>
                <th className="px-3 py-2">{tx(eui.note, lang)}</th>
                <th className="px-3 py-2" />
              </tr>
            </thead>
            <tbody>
              {shown.map((e) => (
                <tr key={e.id} className="border-t border-line align-top">
                  <td className="whitespace-nowrap px-3 py-2">{showDate(e.date, lang)}</td>
                  <td className="px-3 py-2">{e.platform || "—"}</td>
                  <td className="px-3 py-2">{e.label || "—"}</td>
                  <td className="break-all px-3 py-2">{e.fileName ? `${e.fileName}${e.note ? ` — ${e.note}` : ""}` : e.note || "—"}</td>
                  <td className="px-3 py-2">
                    <button type="button" onClick={() => onRemove(e.id)} className="grid size-10 place-items-center rounded-full text-muted hover:bg-sage" aria-label={tx(eui.remove, lang)}>
                      <Trash2 className="size-4" aria-hidden="true" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}

      {entries.length > 0 && shown.length > 0 && (
        <ol className={`relative space-y-3 pl-6 before:absolute before:inset-y-2 before:left-2 before:w-0.5 before:rounded-full before:bg-teal/20 ${view === "table" ? "md:hidden" : ""}`}>
          <AnimatePresence initial={false}>
            {shown.map((e) => {
              const isEdit = editing === e.id;
              return (
                <motion.li key={e.id} layout initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 10 }} className="relative">
                  <span aria-hidden="true" className={`absolute -left-[22px] top-4 size-3.5 rounded-full border-2 border-white shadow ${e.kind === "file" ? "bg-coral" : "bg-teal"}`} />
                  <div className="rounded-2xl border border-line bg-white p-3 shadow-soft transition hover:shadow-lift">
                    <div className="flex flex-wrap items-center gap-1.5 text-[12px]">
                      <span className="font-bold text-teal-dark">{showDate(e.date, lang)}</span>
                      {e.platform && <span className="rounded-full bg-sage px-2 py-0.5 font-semibold text-teal">{e.platform}</span>}
                      {e.label && <span className="rounded-full bg-peach px-2 py-0.5 font-semibold text-teal-dark">{e.label}</span>}
                      <span className={`ml-auto rounded-full px-2 py-0.5 font-bold ${e.kind === "file" ? "bg-sun/60 text-teal-dark" : "bg-mint text-teal"}`}>{tx(e.kind === "file" ? eui.statusFp : eui.statusRecorded, lang)}</span>
                    </div>
                    {e.fileName && <p className="mt-1.5 break-all text-[14px] font-semibold text-heading">{e.fileName}</p>}
                    {e.hash && <p className="break-all font-mono text-[11px] text-muted">{e.hash}</p>}
                    {isEdit ? (
                      <div className="mt-2 grid gap-2">
                        <select value={draft.label} onChange={(ev) => setDraft((d) => ({ ...d, label: ev.target.value }))} className={field}>
                          <option value="">—</option>
                          {labels.map((p) => (
                            <option key={p.en} value={tx(p, lang)}>{tx(p, lang)}</option>
                          ))}
                        </select>
                        <textarea value={draft.note} onChange={(ev) => setDraft((d) => ({ ...d, note: ev.target.value }))} rows={2} className={`${field} py-2`} aria-label={tx(eui.note, lang)} />
                      </div>
                    ) : (
                      e.note && <p className="mt-1.5 whitespace-pre-wrap text-[14px] leading-relaxed text-ink">{e.note}</p>
                    )}
                    <div className="mt-2 flex gap-1.5">
                      {isEdit ? (
                        <button type="button" onClick={() => { onUpdate(e.id, draft); setEditing(null); }} className="inline-flex min-h-10 items-center gap-1 rounded-full bg-teal px-3 text-[12.5px] font-bold text-white">
                          <Check className="size-3.5" aria-hidden="true" />
                          {tx(eui.save, lang)}
                        </button>
                      ) : (
                        <button type="button" onClick={() => { setDraft({ note: e.note, label: e.label }); setEditing(e.id); }} className="inline-flex min-h-10 items-center gap-1 rounded-full border border-line px-3 text-[12.5px] font-semibold text-teal hover:bg-sage">
                          <Pencil className="size-3.5" aria-hidden="true" />
                          {tx(eui.edit, lang)}
                        </button>
                      )}
                      <button type="button" onClick={() => onRemove(e.id)} className="inline-flex min-h-10 items-center gap-1 rounded-full border border-line px-3 text-[12.5px] font-semibold text-muted hover:bg-sage">
                        <Trash2 className="size-3.5" aria-hidden="true" />
                        {tx(eui.remove, lang)}
                      </button>
                    </div>
                  </div>
                </motion.li>
              );
            })}
          </AnimatePresence>
        </ol>
      )}
      <p className="text-[12px] text-muted">{tx(eui.notLegal, lang)}</p>
    </div>
  );
}

/* ------------------------------------------------------------------ export */

type Kind = "pdf" | "csv" | "txt" | "zip";
type ExportProps = { entries: LogEntry[]; files: FileRec[]; getFile: (id: string) => File | undefined; onExported: () => void };

const download = (data: BlobPart, type: string, name: string) => {
  const url = URL.createObjectURL(new Blob([data], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
};

export function ExportArea({ entries, files, getFile, onExported }: ExportProps) {
  const lang = useLang();
  const [ask, setAsk] = useState<Kind | null>(null);
  const [originals, setOriginals] = useState<"yes" | "no" | null>(null);
  const [state, setState] = useState<Partial<Record<Kind, "working" | "done">>>({});
  const printRef = useRef<HTMLDivElement>(null);
  const fps = files.filter((f) => f.status === "done" && f.hash);
  const headers = lang === "bn" ? ["তারিখ", "প্ল্যাটফর্ম", "ধরন", "বর্ণনা", "ফাইল", "আকার (বাইট)", "এসএইচএ-২৫৬"] : ["date", "platform", "label", "note", "file", "size (bytes)", "sha256"];
  const limits = eui.limits.map((l) => tx(l, lang));
  const empty = !entries.length;

  const [stamp, setStamp] = useState("");
  const run = async (k: Kind) => {
    const stamp = new Date().toLocaleString(lang === "bn" ? "bn-BD" : "en-GB");
    setStamp(stamp);
    setAsk(null);
    setState((s) => ({ ...s, [k]: "working" }));
    try {
      if (k === "csv") download(toCsv(entries, headers), "text/csv;charset=utf-8", "log.csv");
      if (k === "txt") download(toText(entries, tx(eui.logTitle, lang), stamp, limits), "text/plain;charset=utf-8", "log.txt");
      if (k === "zip") {
        const enc = new TextEncoder();
        const parts = [
          { name: "log.csv", data: enc.encode(toCsv(entries, headers)) },
          { name: "fingerprints.txt", data: enc.encode(fps.map((f) => `${f.name}\t${f.size}\tSHA-256 ${f.hash}`).join("\n") + "\n\n" + limits.join("\n")) },
        ];
        if (originals === "yes") {
          const chosen = fps.map((f) => ({ f, file: getFile(f.id) })).filter((x) => x.file);
          const names = safeNames(chosen.map((x) => x.f.name));
          for (let i = 0; i < chosen.length; i++) parts.push({ name: `files/${names[i]}`, data: new Uint8Array(await chosen[i].file!.arrayBuffer()) });
        }
        const zip = makeZip(parts);
        download(zip.buffer as ArrayBuffer, "application/zip", "notes.zip");
      }
      if (k === "pdf") {
        // let the timestamp render into the print summary first
        await new Promise<void>((r) => requestAnimationFrame(() => requestAnimationFrame(() => r())));
        await new Promise<void>((res) => {
          const after = () => {
            window.removeEventListener("afterprint", after);
            res();
          };
          window.addEventListener("afterprint", after);
          printArea(printRef.current);
          setTimeout(after, 60000);
        });
      }
      setState((s) => ({ ...s, [k]: "done" }));
      onExported();
    } catch {
      setState((s) => ({ ...s, [k]: undefined }));
    }
  };

  const cards: { k: Kind; Icon: typeof FileText; meta: { t: { bn: string; en: string }; d: { bn: string; en: string }; f: { bn: string; en: string } }; tone: string; extra?: Kind }[] = [
    { k: "pdf", Icon: Printer, meta: eui.pdf, tone: "bg-mint" },
    { k: "csv", Icon: FileText, meta: eui.csv, tone: "bg-sun/50", extra: "txt" },
    { k: "zip", Icon: FileArchive, meta: eui.zip, tone: "bg-peach" },
  ];

  return (
    <div>
      <ul className="grid gap-2 md:grid-cols-3">
        {cards.map(({ k, Icon, meta, tone, extra }, i) => {
          const st = state[k] ?? (extra ? state[extra] : undefined);
          return (
            <motion.li key={k} initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.08 }} className="group flex flex-col rounded-2xl border border-line bg-white p-3 shadow-soft transition duration-300 hover:-translate-y-1 hover:shadow-lift">
              <div className="flex items-start justify-between gap-2">
                <span className={`grid size-10 place-items-center rounded-xl text-teal transition-transform duration-300 group-hover:-rotate-6 ${tone}`}>
                  <Icon className="size-5" aria-hidden="true" />
                </span>
                <span className="rounded-full bg-cream-2 px-2.5 py-0.5 text-[11.5px] font-bold text-teal-dark">{tx(meta.f, lang)}</span>
              </div>
              <h3 className="mt-2 text-[15px] font-bold text-heading">{tx(meta.t, lang)}</h3>
              <p className="mt-1 text-[13px] leading-snug text-ink/75">{tx(meta.d, lang)}</p>
              <div className="mt-auto flex flex-wrap gap-2 pt-3">
                <button type="button" disabled={empty || st === "working"} onClick={() => { setOriginals(null); setAsk(k); }} aria-label={`${tx(meta.t, lang)} — ${extra ? (lang === "bn" ? "সিএসভি" : "CSV") : tx(eui.exportBtn, lang)}`} className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-teal px-4 text-[13.5px] font-bold text-white transition hover:bg-teal-600 disabled:opacity-40">
                  {st === "working" ? tx(eui.working, lang) : extra ? (lang === "bn" ? "সিএসভি" : "CSV") : tx(eui.exportBtn, lang)}
                </button>
                {extra && (
                  <button type="button" disabled={empty || st === "working"} onClick={() => setAsk(extra)} className="min-h-11 rounded-full border border-teal/40 px-4 text-[13.5px] font-semibold text-teal hover:bg-sage disabled:opacity-40">
                    {lang === "bn" ? "টেক্সট" : "Text"}
                  </button>
                )}
              </div>
              <AnimatePresence>
                {st === "done" && (
                  <motion.p initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} role="status" className="mt-2 flex items-center gap-1.5 text-[12.5px] font-semibold text-teal">
                    <Check className="size-4" aria-hidden="true" />
                    {tx(k === "pdf" ? eui.printed : eui.done, lang)}
                  </motion.p>
                )}
              </AnimatePresence>
            </motion.li>
          );
        })}
      </ul>
      {empty && <p className="mt-3 text-[13px] text-muted">{tx(eui.emptyExport, lang)}</p>}

      <Sheet open={!!ask} onClose={() => setAsk(null)} title={tx(eui.warnTitle, lang)} side="center">
        <p className="text-[14.5px] leading-relaxed text-ink">{tx(eui.warn, lang)}</p>
        {ask === "zip" && (
          <fieldset className="mt-4">
            <legend className="text-[14px] font-bold text-heading">{tx(eui.includeOriginals, lang)}</legend>
            <div className="mt-2 grid gap-2">
              {(["no", "yes"] as const).map((v) => (
                <label key={v} className={`flex min-h-12 cursor-pointer items-center gap-3 rounded-2xl border px-3 text-[14px] ${originals === v ? "border-teal bg-mint" : "border-line bg-white"}`}>
                  <input type="radio" name="orig" checked={originals === v} onChange={() => setOriginals(v)} className="size-4.5 accent-[#176F65]" />
                  {tx(v === "yes" ? eui.includeYes : eui.includeNo, lang)}
                </label>
              ))}
            </div>
          </fieldset>
        )}
        <div className="mt-4 flex flex-wrap gap-2">
          <button type="button" disabled={ask === "zip" && !originals} onClick={() => ask && run(ask)} className="inline-flex min-h-12 items-center gap-1.5 rounded-full bg-teal px-5 text-[14.5px] font-bold text-white disabled:opacity-40">
            <Check className="size-4.5" aria-hidden="true" />
            {tx(eui.continue, lang)}
          </button>
          <button type="button" onClick={() => setAsk(null)} className="min-h-12 rounded-full border border-line bg-white px-4 text-[14px] font-semibold text-teal">
            {tx(eui.no, lang)}
          </button>
        </div>
      </Sheet>

      {/* printable summary (hidden on screen) */}
      <div ref={printRef} className="hidden print:block">
        <div className="p-8 text-[12pt] text-ink">
          <h1 className="text-[20pt] font-bold">{tx(eui.logTitle, lang)}</h1>
          <p className="mt-1 text-[10pt]">{stamp}</p>
          <ol className="mt-4 space-y-2">
            {[...entries].sort(byDate).map((e, i) => (
              <li key={e.id} className="border-b border-line pb-2">
                <b>{num(i + 1, lang)}. {showDate(e.date, lang)}</b>
                {e.platform ? ` · ${e.platform}` : ""}
                {e.label ? ` · ${e.label}` : ""}
                {e.note && <div>{e.note}</div>}
                {e.fileName && <div>{e.fileName}</div>}
                {e.hash && <div className="break-all font-mono text-[9pt]">SHA-256: {e.hash}</div>}
              </li>
            ))}
          </ol>
          <ul className="mt-6 space-y-1 text-[10pt]">
            {limits.map((l) => (
              <li key={l}>• {l}</li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
