"use client";

import { Check, Copy, FileCheck2, Fingerprint } from "lucide-react";
import { useState } from "react";
import { tx, useLang } from "@/components/resources/shared";
import { ResourceMini, useChatData } from "../data";
import type { ToolProps } from "./types";
import { Hash } from "@/components/agent/ui";

/**
 * Evidence kit: a checklist from the verified guide, plus an on-device SHA-256 fingerprint.
 * The chosen file is read locally with Web Crypto — it is never uploaded anywhere.
 */
export default function EvidenceTool({ onResult }: ToolProps) {
  const lang = useLang();
  const { byId } = useChatData();
  const guide = byId("guide-evidence");
  const items = [...(guide?.steps ?? []), ...(guide?.prepare ?? [])];
  const [ticked, setTicked] = useState<number[]>([]);
  const [hash, setHash] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(false);
  const [copied, setCopied] = useState(false);

  const onFile = async (f?: File) => {
    if (!f) return;
    setBusy(true);
    setErr(false);
    try {
      const buf = await f.arrayBuffer();
      const d = await crypto.subtle.digest("SHA-256", buf);
      const hex = [...new Uint8Array(d)].map((x) => x.toString(16).padStart(2, "0")).join("");
      setHash(hex);
      onResult({ note: { bn: "ফাইলের ডিজিটাল ছাপ (SHA-256) এই ডিভাইসেই তৈরি হয়েছে — ফাইলটি কোথাও পাঠানো হয়নি।", en: "A SHA-256 fingerprint was created on this device — the file was not sent anywhere." }, step: "evidence" });
    } catch {
      setErr(true);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      {items.length > 0 && (
        <div>
          <h3 className="text-[15px] font-bold text-heading">{lang === "bn" ? "চেকলিস্ট" : "Checklist"}</h3>
          <ul className="mt-2 space-y-1.5">
            {items.map((it, i) => {
              const on = ticked.includes(i);
              return (
                <li key={it.en}>
                  <label className={`flex min-h-12 cursor-pointer items-start gap-3 rounded-2xl border p-3 text-[14px] ${on ? "border-teal/40 bg-mint" : "border-line bg-white"}`}>
                    <input type="checkbox" checked={on} onChange={() => setTicked((t) => (on ? t.filter((x) => x !== i) : [...t, i]))} className="mt-0.5 size-4.5 accent-[#176F65]" />
                    <span className={on ? "text-teal-dark" : "text-ink"}>{tx(it, lang)}</span>
                  </label>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      <div className="rounded-2xl border border-line bg-white p-4">
        <h3 className="flex items-center gap-2 text-[15px] font-bold text-heading">
          <Fingerprint className="size-5 text-teal" aria-hidden="true" />
          {lang === "bn" ? "ফাইলের ডিজিটাল ছাপ" : "File fingerprint"}
        </h3>
        <p className="mt-1 text-[13.5px] leading-relaxed text-muted">
          {lang === "bn"
            ? "একটি স্ক্রিনশট বা ফাইল বেছে নিলে তার একটি অনন্য ছাপ (SHA-256) তৈরি হবে — পরে দেখানো যায় যে ফাইলটি বদলানো হয়নি। ফাইলটি আপনার ডিভাইস থেকে কোথাও যায় না।"
            : "Choose a screenshot or file to create its unique fingerprint (SHA-256) — it can later show the file wasn't changed. The file never leaves your device."}
        </p>
        <label className="mt-3 inline-flex min-h-12 cursor-pointer items-center gap-2 rounded-full bg-teal px-5 text-[14px] font-bold text-white hover:bg-teal-600">
          <FileCheck2 className="size-4.5" aria-hidden="true" />
          {busy ? (lang === "bn" ? "তৈরি হচ্ছে…" : "Creating…") : lang === "bn" ? "ফাইল বেছে নিন" : "Choose a file"}
          <input type="file" className="sr-only" onChange={(e) => onFile(e.target.files?.[0])} />
        </label>
        {err && <p className="mt-2 text-[13px] text-teal-dark">{lang === "bn" ? "ছাপ তৈরি করা যায়নি। অন্য ফাইল দিয়ে চেষ্টা করুন।" : "Couldn't create the fingerprint. Try another file."}</p>}
        {hash && (
          <div className="mt-3 rounded-xl bg-mint p-3">
            <p className="text-[12.5px] font-semibold text-teal-dark">SHA-256</p>
            <p className="mt-1 text-[12px] text-ink"><Hash value={hash} /></p>
            <button
              type="button"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(hash);
                  setCopied(true);
                } catch {
                  /* ignore */
                }
              }}
              className="mt-2 inline-flex min-h-10 items-center gap-1.5 rounded-full bg-white px-3 text-[12.5px] font-semibold text-teal"
            >
              {copied ? <Check className="size-3.5" aria-hidden="true" /> : <Copy className="size-3.5" aria-hidden="true" />}
              {copied ? (lang === "bn" ? "কপি হয়েছে" : "Copied") : lang === "bn" ? "কপি করুন" : "Copy"}
            </button>
          </div>
        )}
      </div>
      {guide && <ResourceMini r={guide} />}
    </div>
  );
}
