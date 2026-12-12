"use client";

import { Search } from "lucide-react";
import { useState } from "react";
import { tx, useLang } from "@/components/resources/shared";
import { matches } from "@/lib/resources/search";
import { ResourceMini, useChatData } from "../data";
import type { ToolProps } from "./types";
import { digits } from "@/lib/i18n/digits";

/** Verified library search — runs in memory; the words are never sent, stored or logged. */
export default function LibraryTool({ age }: ToolProps) {
  const lang = useLang();
  const { resources } = useChatData();
  const [q, setQ] = useState("");
  // minors never see adults-only services or the guide that routes to StopNCII
  const pool = resources.filter((r) => !(age === "under18" && (r.adultsOnly || r.id === "guide-removal")));
  const list = (q.trim() ? pool.filter((r) => matches(r, q)) : pool.filter((r) => r.kind === "guide")).slice(0, 8);
  return (
    <div className="space-y-3">
      <label className="flex items-center gap-2 rounded-2xl border border-line bg-white px-3 focus-within:border-teal">
        <Search className="size-4.5 text-teal" aria-hidden="true" />
        <span className="sr-only">{lang === "bn" ? "লাইব্রেরিতে খুঁজুন" : "Search the library"}</span>
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} autoComplete="off" spellCheck={false} placeholder={lang === "bn" ? "যেমন: প্রমাণ, হ্যাক, আইনি সহায়তা" : "e.g. evidence, hacked, legal aid"} className="min-h-12 w-full bg-transparent text-[15px] outline-none" />
      </label>
      <p className="text-[12.5px] text-muted">{lang === "bn" ? "খোঁজা শব্দ কোথাও পাঠানো বা সেভ হয় না।" : "Your search words are never sent or saved."}</p>
      <div className="grid gap-2">
        {list.length ? list.map((r) => <ResourceMini key={r.id} r={r} />) : <p className="text-[13.5px] text-muted">{lang === "bn" ? "কিছু পাওয়া যায়নি। অন্য শব্দে চেষ্টা করুন।" : "Nothing found. Try other words."}</p>}
      </div>
      <p className="sr-only" aria-live="polite">{tx({ bn: `${digits(list.length, "bn")}টি ফলাফল`, en: `${list.length} results` }, lang)}</p>
    </div>
  );
}
