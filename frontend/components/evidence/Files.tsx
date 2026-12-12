"use client";

import { AlertTriangle, Check, CheckCircle2, Copy, FileCheck2, FileWarning, ScanSearch, Upload, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useRef, useState } from "react";
import { tx, useLang } from "@/components/resources/shared";
import { eui } from "@/lib/evidence/ui";
import { FingerprintArt } from "./Art";
import { hashFile, type HashJob } from "./hasher";
import { Hash } from "@/components/agent/ui";

export type FileRec = {
  id: string;
  name: string;
  size: number;
  status: "hashing" | "done" | "cancelled" | "error" | "dup" | "big" | "empty";
  progress: number;
  hash?: string;
};

const fmtSize = (n: number, lang: "bn" | "en") => {
  const u = n < 1024 ? [n, "B"] : n < 1048576 ? [n / 1024, "KB"] : [n / 1048576, "MB"];
  const v = (u[0] as number).toLocaleString(lang === "bn" ? "bn-BD" : "en", { maximumFractionDigits: 1 });
  const unit = lang === "bn" ? { B: "বাইট", KB: "কেবি", MB: "এমবি" }[u[1] as string] : u[1];
  return `${v} ${unit}`;
};

function CopyBtn({ text }: { text: string }) {
  const lang = useLang();
  const [ok, setOk] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setOk(true);
          setTimeout(() => setOk(false), 1600);
        } catch {
          /* clipboard blocked */
        }
      }}
      className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-white px-3 text-[12.5px] font-semibold text-teal shadow-soft hover:bg-sage"
    >
      <AnimatePresence mode="wait" initial={false}>
        <motion.span key={String(ok)} initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.6, opacity: 0 }} className="grid">
          {ok ? <Check className="size-3.5" aria-hidden="true" /> : <Copy className="size-3.5" aria-hidden="true" />}
        </motion.span>
      </AnimatePresence>
      <span aria-live="polite">{tx(ok ? eui.copied : eui.copy, lang)}</span>
    </button>
  );
}

type Props = {
  files: FileRec[];
  supported: boolean;
  onAdd: (list: FileList | File[]) => void;
  onCancel: (id: string) => void;
  onRemove: (id: string) => void;
};

/** Step 2 — fingerprints. No previews or thumbnails are ever shown. */
export function Files({ files, supported, onAdd, onCancel, onRemove }: Props) {
  const lang = useLang();
  const [over, setOver] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  if (!supported)
    return <p className="rounded-3xl border border-line bg-sun/40 p-4 text-[14px] text-teal-dark">{tx(eui.noSupport, lang)}</p>;

  return (
    <div className="space-y-2">
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setOver(false);
          if (e.dataTransfer.files.length) onAdd(e.dataTransfer.files);
        }}
        className={`flex flex-col items-center gap-3 rounded-2xl border-2 border-dashed p-4 text-center transition-colors duration-300 sm:flex-row sm:text-left ${over ? "border-teal bg-mint" : "border-teal/30 bg-white"}`}
      >
        <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-mint text-teal">
          <Upload className="size-5" aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[15px] font-bold text-heading">{tx(eui.choose, lang)}</p>
          <p className="text-[13px] text-muted">{tx(eui.drop, lang)}</p>
        </div>
        <button type="button" onClick={() => input.current?.click()} className="inline-flex min-h-12 items-center gap-2 rounded-full bg-teal px-5 text-[14.5px] font-bold text-white transition hover:-translate-y-0.5 hover:bg-teal-600">
          <FileCheck2 className="size-4.5" aria-hidden="true" />
          {tx(eui.choose, lang)}
        </button>
        <input
          ref={input}
          type="file"
          multiple
          className="sr-only"
          tabIndex={-1}
          onChange={(e) => {
            if (e.target.files?.length) onAdd(e.target.files);
            e.target.value = "";
          }}
        />
      </div>

      {files.length === 0 ? (
        <div className="flex items-center gap-3 rounded-2xl border border-line bg-cream-2 p-3">
          <FingerprintArt size={48} />
          <p className="text-[13.5px] text-muted">{tx(eui.noFiles, lang)}</p>
        </div>
      ) : (
        <ul className="grid gap-2">
          <AnimatePresence initial={false}>
            {files.map((f) => {
              const bad = f.status === "error" || f.status === "big" || f.status === "empty";
              const label =
                f.status === "hashing" ? eui.generating : f.status === "done" ? eui.ready : f.status === "cancelled" ? eui.cancelled : f.status === "dup" ? eui.ready : eui.readErr;
              return (
                <motion.li key={f.id} layout initial={{ opacity: 0, y: 14, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, x: 20 }} transition={{ duration: 0.3 }} className="flex flex-col gap-3 rounded-2xl border border-line bg-white p-3 shadow-soft sm:flex-row sm:items-center">
                  <div className={`grid shrink-0 place-items-center self-center rounded-2xl p-1 ${f.status === "done" ? "bg-mint" : "bg-cream-2"}`}>
                    <FingerprintArt hash={f.status === "done" || f.status === "dup" ? f.hash : null} size={68} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="min-w-0 break-all text-[14.5px] font-bold text-heading">{f.name}</p>
                      <span className={`rounded-full px-2 py-0.5 text-[11.5px] font-bold ${f.status === "done" ? "bg-mint text-teal" : bad ? "bg-sun/60 text-teal-dark" : "bg-sage text-teal-dark"}`}>{tx(label, lang)}</span>
                    </div>
                    <p className="text-[12.5px] text-muted">{fmtSize(f.size, lang)}</p>
                    {f.status === "hashing" && (
                      <div className="mt-2" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(f.progress * 100)} aria-label={tx(eui.generating, lang)}>
                        <div className="h-2 overflow-hidden rounded-full bg-sage">
                          <motion.div className="h-full rounded-full bg-teal" animate={{ width: `${Math.round(f.progress * 100)}%` }} transition={{ duration: 0.2 }} />
                        </div>
                        <p className="mt-1 text-[12px] text-muted">{Math.round(f.progress * 100).toLocaleString(lang === "bn" ? "bn-BD" : "en")}%</p>
                      </div>
                    )}
                    {(f.status === "done" || f.status === "dup") && f.hash && (
                      <div className="mt-2 rounded-2xl bg-cream-2 p-2.5">
                        <p className="text-[11.5px] font-semibold text-teal-dark">SHA-256</p>
                        <p className="text-[11.5px] leading-relaxed text-ink"><Hash value={f.hash} /></p>
                      </div>
                    )}
                    {f.status === "dup" && <p className="mt-2 flex items-center gap-1.5 text-[13px] text-teal-dark"><FileWarning className="size-4" aria-hidden="true" />{tx(eui.dup, lang)}</p>}
                    {f.status === "big" && <p className="mt-2 text-[13px] text-teal-dark">{tx(eui.tooBig, lang)}</p>}
                    {f.status === "empty" && <p className="mt-2 text-[13px] text-teal-dark">{tx(eui.empty, lang)}</p>}
                    {f.status === "error" && <p className="mt-2 text-[13px] text-teal-dark">{tx(eui.readErr, lang)}</p>}
                    <div className="mt-2 flex flex-wrap gap-2">
                      {f.status === "done" && f.hash && <CopyBtn text={f.hash} />}
                      {f.status === "hashing" ? (
                        <button type="button" onClick={() => onCancel(f.id)} className="inline-flex min-h-10 items-center gap-1 rounded-full border border-line px-3 text-[12.5px] font-semibold text-muted hover:bg-sage">
                          <X className="size-3.5" aria-hidden="true" />
                          {tx(eui.cancel, lang)}
                        </button>
                      ) : (
                        <button type="button" onClick={() => onRemove(f.id)} className="inline-flex min-h-10 items-center gap-1 rounded-full border border-line px-3 text-[12.5px] font-semibold text-muted hover:bg-sage">
                          <X className="size-3.5" aria-hidden="true" />
                          {tx(eui.remove, lang)}
                        </button>
                      )}
                    </div>
                  </div>
                </motion.li>
              );
            })}
          </AnimatePresence>
        </ul>
      )}
      <p className="text-[12px] text-muted">{tx(eui.decorative, lang)}</p>
    </div>
  );
}

/** Comparison mode: hash a file again and compare with a recorded fingerprint, side by side. */
export function Verify({ files, supported }: { files: FileRec[]; supported: boolean }) {
  const lang = useLang();
  const done = files.filter((f) => f.status === "done" && f.hash);
  const [target, setTarget] = useState<string>("");
  const [result, setResult] = useState<{ hash: string; progress: number; state: "hashing" | "done" | "error" } | null>(null);
  const job = useRef<HashJob | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const ref = done.find((f) => f.id === target) ?? done[0];
  const match = result?.state === "done" && ref?.hash === result.hash;

  const check = (file?: File) => {
    if (!file || !ref) return;
    job.current?.cancel();
    setResult({ hash: "", progress: 0, state: "hashing" });
    const j = hashFile(file, (p) => setResult((r) => (r ? { ...r, progress: p } : r)));
    job.current = j;
    j.promise.then((hash) => setResult({ hash, progress: 1, state: "done" })).catch((e: Error) => setResult(e.message === "cancelled" ? null : { hash: "", progress: 0, state: "error" }));
  };

  if (!supported) return null;
  return (
    <div className="rounded-2xl border border-line bg-white p-3.5 shadow-soft">
      <h3 className="flex items-center gap-2 text-[16px] font-bold text-heading">
        <ScanSearch className="size-5 text-teal" aria-hidden="true" />
        {tx(eui.verifyTitle, lang)}
      </h3>
      <p className="mt-1 text-[13.5px] text-muted">{tx(eui.verifySub, lang)}</p>
      {!done.length ? (
        <p className="mt-3 rounded-2xl bg-cream-2 p-3 text-[13px] text-muted">{tx(eui.needOne, lang)}</p>
      ) : (
        <>
          <div className="mt-3 flex flex-wrap items-end gap-2">
            <label className="min-w-0 flex-1 text-[12.5px] font-semibold text-teal-dark">
              {tx(eui.compareWith, lang)}
              <select value={ref?.id} onChange={(e) => { setTarget(e.target.value); setResult(null); }} className="mt-1 block min-h-12 w-full rounded-2xl border border-line bg-cream-2 px-3 text-[14px] text-ink">
                {done.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.name}
                  </option>
                ))}
              </select>
            </label>
            <button type="button" onClick={() => input.current?.click()} className="inline-flex min-h-12 items-center gap-2 rounded-full bg-teal px-5 text-[14px] font-bold text-white hover:bg-teal-600">
              <FileCheck2 className="size-4.5" aria-hidden="true" />
              {tx(eui.pickCheck, lang)}
            </button>
            <input ref={input} type="file" className="sr-only" tabIndex={-1} onChange={(e) => { check(e.target.files?.[0]); e.target.value = ""; }} />
          </div>
          {result && (
            <div className="mt-4 grid grid-cols-2 gap-3">
              <div className="flex flex-col items-center rounded-2xl bg-cream-2 p-3">
                <FingerprintArt hash={ref?.hash} size={96} tone={result.state === "done" ? (match ? "sage" : "teal") : "teal"} />
                <p className="mt-1 text-center text-[10.5px] text-muted">{ref?.hash && <Hash value={ref.hash} short />}</p>
              </div>
              <div className="flex flex-col items-center rounded-2xl bg-cream-2 p-3">
                <FingerprintArt hash={result.state === "done" ? result.hash : null} size={96} tone={result.state === "done" ? (match ? "sage" : "warn") : "teal"} />
                <p className="mt-1 break-all text-center font-mono text-[10.5px] text-muted">{result.state === "done" ? <Hash value={result.hash} short /> : `${Math.round(result.progress * 100)}%`}</p>
              </div>
              <AnimatePresence mode="wait">
                {result.state === "done" && (
                  <motion.p key={String(match)} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} role="status" className={`col-span-2 flex items-center gap-2 rounded-2xl px-3 py-2.5 text-[14px] font-semibold ${match ? "bg-mint text-teal-dark" : "bg-peach text-teal-dark"}`}>
                    {match ? <CheckCircle2 className="size-5" aria-hidden="true" /> : <AlertTriangle className="size-5 text-coral" aria-hidden="true" />}
                    {tx(match ? eui.match : eui.mismatch, lang)}
                  </motion.p>
                )}
                {result.state === "error" && <p className="col-span-2 rounded-2xl bg-sun/40 px-3 py-2 text-[13.5px] text-teal-dark">{tx(eui.readErr, lang)}</p>}
              </AnimatePresence>
            </div>
          )}
        </>
      )}
    </div>
  );
}
