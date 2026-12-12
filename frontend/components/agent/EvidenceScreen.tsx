"use client";

import { Download, FilePlus, ShieldCheck, Trash2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { dangerOf, postJSON, type Danger, type S } from "@/lib/api/client";
import { setMemory, useMemory } from "@/lib/api/memory";
import { platforms } from "@/lib/evidence/content";
import { bi, btn, btnGhost, Busy, card, CrisisScreen, field, Hash, Page, Refusal, ReviewBadge, SourceLink, tx, useLang, useT } from "./ui";
import { digits } from "@/lib/i18n/digits";

type Item = S["EvidenceItem"];
const KINDS: { id: Item["kind"]; label: S["Bi"] }[] = [
  { id: "screenshot", label: bi("স্ক্রিনশট", "Screenshot") },
  { id: "message", label: bi("মেসেজ", "Message") },
  { id: "profile", label: bi("প্রোফাইল", "Profile") },
  { id: "link", label: bi("লিংক", "Link") },
];

/** ISO 8601 with the phone's own UTC offset, e.g. 2026-12-12T10:05:00+06:00. */
export function isoWithOffset(d: Date): string {
  const p = (n: number) => String(Math.trunc(Math.abs(n))).padStart(2, "0");
  const off = -d.getTimezoneOffset();
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}${off >= 0 ? "+" : "-"}${p(off / 60)}:${p(off % 60)}`;
}

async function sha256(file: Blob): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", await file.arrayBuffer());
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
}

function download(name: string, text: string, type: string) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = Object.assign(document.createElement("a"), { href: url, download: name });
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function EvidenceScreen() {
  const lang = useLang();
  const t = useT();
  const { evidence, ageBand } = useMemory();
  const [hashing, setHashing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const [out, setOut] = useState<S["EvidenceOut"] | null>(null);
  const [danger, setDanger] = useState<Danger | null>(null);

  if (danger) return <CrisisScreen danger={danger} onClose={() => setDanger(null)} />;

  const edit = (i: number, patch: Partial<Item>) => {
    setOut(null);
    setMemory({ evidence: evidence.map((x, j) => (j === i ? { ...x, ...patch } : x)) });
  };

  async function addFiles(files: FileList | null) {
    if (!files?.length) return;
    setHashing(true);
    setOut(null);
    try {
      const added: Item[] = [];
      for (const f of Array.from(files)) {
        added.push({ kind: "screenshot", sha256: await sha256(f), capturedAt: isoWithOffset(new Date(f.lastModified || Date.now())), platform: "Facebook", url: null, note: null });
      }
      setMemory({ evidence: [...evidence, ...added] });
    } finally {
      setHashing(false);
    }
  }

  async function record() {
    setBusy(true);
    setError(null);
    try {
      const res = await postJSON<S["EvidenceOut"]>("/api/evidence/record", { items: evidence, ageBand } satisfies S["EvidenceIn"]);
      const d = dangerOf(res);
      if (d) return setDanger(d);
      setOut(res);
    } catch (e) {
      setError(e);
    } finally {
      setBusy(false);
    }
  }

  const asText = (o: S["EvidenceOut"]) =>
    [
      lang === "bn" ? "প্রমাণের তালিকা" : "Evidence log",
      ...o.log.rows.map((r) => `${r.n}. ${r.kind} | ${r.platform} | ${r.capturedAt} | SHA-256 ${r.sha256}${r.url ? ` | ${r.url}` : ""}${r.note ? ` | ${r.note}` : ""}`),
      `Log hash: ${o.log.logHash}`,
      "",
      tx(o.legalNote, lang),
      "",
      tx(o.certificateGuide, lang),
      ...o.quotes.map((q) => `${q.section}: "${q.text}" (${q.url})`),
    ].join("\n");

  return (
    <Page
      title={bi("প্রমাণের তালিকা", "Evidence log")}
      intro={bi(
        "ফাইল আপনার ফোন থেকে কোথাও যায় না। শুধু তারিখ, প্ল্যাটফর্ম আর ডিজিটাল ছাপ (SHA-256) তালিকা বানাতে আমাদের সার্ভারে যায়; তালিকাটি আপনাকে ফেরত দেওয়া হয়, কিছুই রাখা হয় না।",
        "The file never leaves your phone. Only its date, platform and fingerprint (SHA-256) go to our server to build your list; it's sent back to you and nothing is saved.",
      )}
    >
      <div className="mt-3 flex items-start gap-2 rounded-2xl bg-mint p-3 text-[15px] text-heading">
        <ShieldCheck className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
        <p>{t(bi("ফাইল আপলোড হয় না। কোনো অন্তরঙ্গ ছবি দেখানোর বা পাঠানোর দরকার নেই।", "Files are not uploaded. You never need to show or send an intimate image."))}</p>
      </div>

      <label className={`${btn} mt-4 cursor-pointer`}>
        <FilePlus className="size-4" aria-hidden="true" />
        {t(bi("ফাইল বেছে নিন", "Pick files"))}
        <input type="file" multiple className="sr-only" onChange={(e) => { void addFiles(e.target.files); e.target.value = ""; }} />
      </label>
      {hashing && <Busy>{t(bi("আপনার ফোনে ছাপ তৈরি হচ্ছে…", "Making fingerprints on your phone…"))}</Busy>}

      {evidence.length > 0 && (
        <ol className="mt-4 space-y-3">
          {evidence.map((it, i) => (
            <li key={`${it.sha256}-${i}`} className="rounded-2xl border border-line bg-white p-3">
              <div className="flex items-center justify-between gap-2">
                <p className="font-mono text-[13px] text-muted">{digits(i + 1, lang)}. <Hash value={it.sha256} short /></p>
                <button type="button" className="inline-flex size-11 items-center justify-center text-muted" aria-label={t(bi("সরান", "Remove"))} onClick={() => { setOut(null); setMemory({ evidence: evidence.filter((_, j) => j !== i) }); }}>
                  <Trash2 className="size-4" aria-hidden="true" />
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <label className="text-[14px] text-muted">
                  {t(bi("ধরন", "Kind"))}
                  <select className={field} value={it.kind} onChange={(e) => edit(i, { kind: e.target.value as Item["kind"] })}>
                    {KINDS.map((k) => <option key={k.id} value={k.id}>{tx(k.label, lang)}</option>)}
                  </select>
                </label>
                <label className="text-[14px] text-muted">
                  {t(bi("প্ল্যাটফর্ম", "Platform"))}
                  <select className={field} value={it.platform} onChange={(e) => edit(i, { platform: e.target.value })}>
                    {platforms.map((p) => <option key={p.en} value={p.en}>{tx(p, lang)}</option>)}
                  </select>
                </label>
              </div>
              <label className="mt-2 block text-[14px] text-muted">
                {t(bi("কখন (ফোনের সময়)", "When (phone time)"))}
                <input className={field} value={it.capturedAt} onChange={(e) => edit(i, { capturedAt: e.target.value })} />
              </label>
              <label className="mt-2 block text-[14px] text-muted">
                {t(bi("লিংক (ঐচ্ছিক)", "Link (optional)"))}
                <input className={field} inputMode="url" autoComplete="off" value={it.url ?? ""} onChange={(e) => edit(i, { url: e.target.value || null })} />
              </label>
              <label className="mt-2 block text-[14px] text-muted">
                {t(bi("নোট (ঐচ্ছিক)", "Note (optional)"))}
                <input className={field} autoComplete="off" value={it.note ?? ""} onChange={(e) => edit(i, { note: e.target.value || null })} />
              </label>
            </li>
          ))}
        </ol>
      )}

      {evidence.length > 0 && (
        <button type="button" className={`${btn} mt-4`} disabled={busy || hashing} onClick={record}>
          {t(bi("নম্বর দেওয়া তালিকা তৈরি করুন", "Make the numbered log"))}
        </button>
      )}
      {busy && <Busy>{t(bi("তালিকা সাজানো হচ্ছে…", "Putting the log in order…"))}</Busy>}
      {error ? <Refusal error={error} /> : null}

      {out && (
        <div className={card}>
          <h2 className="text-[18px] font-bold text-heading">{t(bi("আপনার তালিকা", "Your log"))}</h2>
          <div className="mt-2 overflow-x-auto">
            <table className="w-full text-left text-[14px]">
              <thead className="text-muted">
                <tr><th className="py-1 pr-2">#</th><th className="pr-2">{t(bi("ধরন", "Kind"))}</th><th className="pr-2">{t(bi("প্ল্যাটফর্ম", "Platform"))}</th><th className="pr-2">{t(bi("সময়", "Time"))}</th><th>SHA-256</th></tr>
              </thead>
              <tbody>
                {out.log.rows.map((r) => (
                  <tr key={r.n} className="border-t border-line align-top">
                    <td className="py-1 pr-2">{r.n}</td><td className="pr-2">{r.kind}</td><td className="pr-2">{r.platform}</td><td className="pr-2">{r.capturedAt}</td><td className="font-mono">{r.sha256.slice(0, 12)}…</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-2 break-all font-mono text-[12.5px] text-muted">Log hash: {out.log.logHash}</p>
          <p className="mt-3 text-[15.5px] leading-relaxed">{tx(out.legalNote, lang)}</p>
          <p className="mt-2 text-[15.5px] leading-relaxed">{tx(out.certificateGuide, lang)}</p>
          {out.quotes.map((q) => (
            <blockquote key={q.section} className="mt-3 border-l-4 border-sage pl-3 text-[15px]">
              <p>“{q.text}”</p>
              <SourceLink url={q.url} label={q.section} checkedOn={out.law?.checkedOn} />
            </blockquote>
          ))}
          {out.captureTips.length > 0 && (
            <ul className="mt-3 list-disc space-y-1 pl-5 text-[15px]">
              {out.captureTips.map((c, i) => <li key={i}>{tx(c, lang)}</li>)}
            </ul>
          )}
          <ReviewBadge status={out.reviewStatus} />
          <div className="mt-4 flex flex-wrap gap-2">
            <button type="button" className={btnGhost} onClick={() => download("evidence-log.txt", asText(out), "text/plain;charset=utf-8")}>
              <Download className="size-4" aria-hidden="true" /> .txt
            </button>
            <button type="button" className={btnGhost} onClick={() => download("evidence-log.json", JSON.stringify(out.log, null, 2), "application/json")}>
              <Download className="size-4" aria-hidden="true" /> .json
            </button>
            <Link href="/case" className={btn}>{t(bi("কেস ফাইলে যোগ করুন", "Use in my case file"))}</Link>
          </div>
        </div>
      )}
    </Page>
  );
}
