"use client";

import { CheckCircle2, FileText, LockKeyhole, Printer, RotateCcw, Scale, ShieldCheck } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useRef, useState } from "react";
import { formatDate, pick } from "@/components/legal/shared";
import type { Bi } from "@/lib/legal/types";
import { isPublishable } from "@/lib/legal/types";
import type { Resource } from "@/lib/resources/types";
import { ui } from "@/lib/resources/ui";
import { SceneBanner } from "./Scenes";
import { printArea, SectionTitle, tx, useLang } from "./shared";

const b = (bn: string, en: string): Bi => ({ bn, en });

const lists = [
  {
    id: "evidence", Icon: FileText, sourceFrom: "guide-evidence",
    title: b("প্রমাণের চেকলিস্ট", "Evidence checklist"),
    intro: b("পরে অভিযোগ বা রিপোর্টে কাজে লাগতে পারে এমন জিনিস।", "Things that may help later with a complaint or report."),
    items: [b("মেসেজ ও পোস্টের স্ক্রিনশট (তারিখ-সময়সহ)", "Screenshots of messages and posts (with date and time)"), b("প্রোফাইল ও পোস্টের লিংক", "Links to profiles and posts"), b("ঘটনার তারিখগুলোর তালিকা", "A list of the dates"), b("মূল মেসেজ মুছিনি", "Original messages not deleted"), b("নিরাপদ জায়গায় কপি রেখেছি", "A copy kept somewhere safe")],
  },
  {
    id: "account", Icon: LockKeyhole, sourceFrom: "guide-2sv",
    title: b("অ্যাকাউন্ট নিরাপত্তার চেকলিস্ট", "Account security checklist"),
    intro: b("অ্যাকাউন্টে অন্য কেউ যেন ঢুকতে না পারে।", "So nobody else can get into your accounts."),
    items: [b("নতুন শক্ত পাসওয়ার্ড", "A new strong password"), b("দুই ধাপের যাচাই চালু", "Two-step verification on"), b("অচেনা ডিভাইস থেকে লগআউট", "Logged out of unknown devices"), b("লগইন সতর্কতা চালু", "Login alerts on"), b("ব্যাকআপ কোড নিরাপদে রাখা", "Backup codes stored safely")],
  },
  {
    id: "filing", Icon: Scale, sourceFrom: "guide-pcsw",
    title: b("অভিযোগের আগে চেকলিস্ট", "Before filing checklist"),
    intro: b("অভিযোগ করবেন কি না — সিদ্ধান্ত আপনার। চাইলে আগে এগুলো গুছিয়ে নিন।", "Whether to file is your decision. If you want, organise these first."),
    items: [b("ঘটনার সংক্ষিপ্ত বিবরণ", "A short account of what happened"), b("প্রমাণের তালিকা", "A list of evidence"), b("কোন সেবায় যোগাযোগ করব জানি", "I know which service to contact"), b("পরিচয় গোপন রাখতে চাইলে তা বলব", "I'll say if I want my identity kept private"), b("বিশ্বস্ত কেউ পাশে আছে", "Someone I trust is with me")],
  },
];

function List({ l, src }: { l: (typeof lists)[number]; src?: Resource }) {
  const lang = useLang();
  const [done, setDone] = useState<boolean[]>(() => l.items.map(() => false));
  const ref = useRef<HTMLDivElement>(null);
  const n = done.filter(Boolean).length;
  const pct = Math.round((n / l.items.length) * 100);
  const Icon = l.Icon;
  const ok = src && isPublishable(src);

  return (
    <div ref={ref} className="relative flex flex-col rounded-[26px] border border-line bg-white p-5 shadow-soft transition-shadow hover:shadow-lift print:shadow-none">
      {/* folded corner */}
      <span aria-hidden="true" className="absolute right-0 top-0 size-10 rounded-bl-2xl rounded-tr-[26px] bg-linear-to-bl from-cream-2 to-sage shadow-soft print:hidden" />
      <div className="flex items-center gap-3">
        <span className="grid size-11 place-items-center rounded-2xl bg-mint text-teal">
          <Icon className="size-5.5" aria-hidden="true" />
        </span>
        <h3 className="text-[17px] font-bold leading-snug text-heading">{tx(l.title, lang)}</h3>
      </div>
      <p className="mt-2 text-[13.5px] text-muted">{tx(l.intro, lang)}</p>

      <div className="mt-3 flex items-center gap-3 print:hidden">
        <div className="relative size-12 shrink-0">
          <svg viewBox="0 0 36 36" className="size-12 -rotate-90" aria-hidden="true">
            <circle cx="18" cy="18" r="15.5" fill="none" stroke="#E8F1EC" strokeWidth="4" />
            <motion.circle cx="18" cy="18" r="15.5" fill="none" stroke="#176F65" strokeWidth="4" strokeLinecap="round" strokeDasharray="97.4" animate={{ strokeDashoffset: 97.4 - (97.4 * pct) / 100 }} transition={{ duration: 0.4 }} />
          </svg>
          <span className="absolute inset-0 grid place-items-center text-[11px] font-bold text-teal" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-label={tx(l.title, lang)}>
            {pct.toLocaleString(lang === "bn" ? "bn-BD" : "en")}%
          </span>
        </div>
        <p className="text-[12px] text-muted">{tx(ui.checklists.local, lang)}</p>
      </div>

      <ul className="mt-3 space-y-1.5">
        {l.items.map((it, i) => (
          <li key={it.en}>
            <label className={`flex cursor-pointer items-start gap-3 rounded-xl border px-3 py-2.5 text-[14px] transition-colors ${done[i] ? "border-teal/30 bg-sage" : "border-line hover:border-teal/40"}`}>
              <input type="checkbox" checked={done[i]} onChange={() => setDone((d) => d.map((v, j) => (j === i ? !v : v)))} className="mt-0.5 size-4.5 shrink-0 accent-teal" />
              <span className={done[i] ? "text-teal-dark" : "text-ink"}>{tx(it, lang)}</span>
            </label>
          </li>
        ))}
      </ul>

      <AnimatePresence>
        {n === l.items.length && (
          <motion.p initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="mt-3 flex items-start gap-2 overflow-hidden rounded-2xl bg-mint px-3 py-2.5 text-[13.5px] font-semibold text-teal-dark print:hidden">
            <CheckCircle2 className="mt-0.5 size-4.5 shrink-0" aria-hidden="true" />
            {tx(ui.checklists.done, lang)}
          </motion.p>
        )}
      </AnimatePresence>

      {ok && (
        <p className="mt-3 flex items-center gap-1.5 text-[12px] text-muted">
          <ShieldCheck className="size-3.5 text-teal" aria-hidden="true" />
          {tx(ui.checklists.source, lang)}: {pick(src.source!.authority, lang)} · {tx(ui.checklists.checked, lang)}: {formatDate(src.checkedOn!, lang)}
        </p>
      )}

      <div className="mt-auto flex gap-2 pt-4 print:hidden">
        <button type="button" onClick={() => setDone(l.items.map(() => false))} className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-line px-4 text-[13.5px] font-semibold text-teal hover:bg-sage">
          <RotateCcw className="size-4" aria-hidden="true" />
          {tx(ui.checklists.reset, lang)}
        </button>
        <button type="button" onClick={() => printArea(ref.current)} className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-teal px-4 text-[13.5px] font-semibold text-white hover:bg-teal-600">
          <Printer className="size-4" aria-hidden="true" />
          {tx(ui.checklists.print, lang)}
        </button>
      </div>
    </div>
  );
}

export function Checklists({ all }: { all: Resource[] }) {
  const lang = useLang();
  return (
    <section id="checklists" aria-labelledby="check-title" className="scroll-mt-32 pt-16">
      <SectionTitle id="check-title" title={tx(ui.checklists.title, lang)} />
      <SceneBanner kind="checklists" />
      <div className="mt-6 grid gap-4 lg:grid-cols-3">
        {lists.map((l) => (
          <List key={l.id} l={l} src={all.find((r) => r.id === l.sourceFrom)} />
        ))}
      </div>
    </section>
  );
}
