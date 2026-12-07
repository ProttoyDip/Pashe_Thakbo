"use client";

import { ArrowDown, ArrowRight, Ban, Flag, Scale, FileText, HardDrive, Share2, Clock3, EyeOff, FolderPen, Keyboard, MessageSquare, Smartphone, UserRound, Check, ChevronDown, ExternalLink, Phone, ThumbsUp, X, ClipboardCheck, Download, Fingerprint, LockKeyhole, NotebookPen, Sparkles, Trash2, WifiOff, type LucideIcon } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import type { Bi } from "@/lib/legal/types";
import { Sheet } from "@/components/chat/Overlays";
import { RotatingWords } from "@/components/resources/Scenes";
import { tx, useLang } from "@/components/resources/shared";
import { useReducedMotionSafe } from "@/hooks/useReducedMotionSafe";
import { publishable } from "@/lib/chat/plan";
import type { LogEntry } from "@/lib/evidence/log";
import { eui } from "@/lib/evidence/ui";
import type { Resource } from "@/lib/resources/types";
import { smoothScrollTo } from "@/lib/smoothScroll";
import { BondhuFace } from "@/components/chat/BondhuFace";
import { routes } from "@/lib/routes";
import { HeroPrint } from "./Art";
import { Collect } from "./Collect";
import { Files, Verify, type FileRec } from "./Files";
import { hashFile, hashingSupported, MAX_BYTES, type HashJob } from "./hasher";
import { EvidenceLog, ExportArea } from "./LogExport";

const stepIcons: LucideIcon[] = [ClipboardCheck, Fingerprint, NotebookPen, Download];
const ids = ["collect", "fingerprint", "log", "export"] as const;
type StepId = (typeof ids)[number];

const subscribeOnline = (cb: () => void) => {
  window.addEventListener("online", cb);
  window.addEventListener("offline", cb);
  return () => {
    window.removeEventListener("online", cb);
    window.removeEventListener("offline", cb);
  };
};
const noop = () => () => {};

let seq = 0;
const uid = () => `e${++seq}`;
const todayIso = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

/**
 * Evidence Kit. Everything — checklist, files, fingerprints, log — lives in this component's
 * memory only. Nothing is stored in the browser, uploaded or logged. Leaving or clearing ends it.
 */
export function EvidenceKit({ resources }: { resources: Resource[] }) {
  const lang = useLang();
  const reduce = useReducedMotionSafe();
  const online = useSyncExternalStore(subscribeOnline, () => navigator.onLine, () => true);
  const supported = useSyncExternalStore(noop, hashingSupported, () => true);
  const lib = useMemo(() => new Map(resources.filter(publishable).map((r) => [r.id, r])), [resources]);
  const byId = useCallback((id: string) => lib.get(id), [lib]);

  const [ticked, setTicked] = useState<string[]>([]);
  const [age, setAge] = useState<"under18" | "adult" | "skip" | null>(null);
  const [files, setFiles] = useState<FileRec[]>([]);
  const [log, setLog] = useState<LogEntry[]>([]);
  const [exported, setExported] = useState(false);
  const [active, setActive] = useState<StepId>("collect");
  const [toast, setToast] = useState<{ text: string; undo?: () => void } | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const jobs = useRef(new Map<string, HashJob>());
  const blobs = useRef(new Map<string, File>());
  const toastTimer = useRef<number | null>(null);
  const filesRef = useRef<FileRec[]>([]);
  useEffect(() => {
    filesRef.current = files;
  }, [files]);

  // end every hashing worker when leaving the page
  useEffect(() => {
    const j = jobs.current;
    const b = blobs.current;
    return () => {
      j.forEach((x) => x.cancel());
      j.clear();
      b.clear();
    };
  }, []);

  // line the Do / Don't card up with the checklist's filter row (re-measured on resize)
  const gridRef = useRef<HTMLDivElement>(null);
  const [asideTop, setAsideTop] = useState(0);
  const [asideEnd, setAsideEnd] = useState(0);
  useEffect(() => {
    const grid = gridRef.current;
    const row = document.querySelector("#ev-collect [role=radiogroup]");
    if (!grid || !row) return;
    // layout position (offsetTop ignores the sections' slide-in transforms)
    const docTop = (el: HTMLElement | null) => {
      let y = 0;
      for (let n = el; n; n = n.offsetParent as HTMLElement | null) y += n.offsetTop;
      return y;
    };
    const measure = () => {
      const t = Math.max(0, docTop(row as HTMLElement) - docTop(grid));
      setAsideTop(t);
      const exp = document.querySelector<HTMLElement>("#ev-export ul");
      if (exp) setAsideEnd(docTop(exp) + exp.offsetHeight - docTop(grid));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(grid);
    return () => ro.disconnect();
  }, []);

  const showToast = (text: string, undo?: () => void) => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
    setToast({ text, undo });
    toastTimer.current = window.setTimeout(() => setToast(null), 5000);
  };

  /* ---------- section tracking for the stepper */
  useEffect(() => {
    const els = ids.map((id) => document.getElementById(`ev-${id}`)).filter((e): e is HTMLElement => !!e);
    const pick = () => {
      const line = window.innerHeight * 0.35;
      let cur: StepId = "collect";
      for (const el of els) if (el.getBoundingClientRect().top <= line) cur = el.id.slice(3) as StepId;
      setActive(cur);
    };
    const io = new IntersectionObserver(pick, { rootMargin: "-35% 0px -64% 0px" });
    els.forEach((e) => io.observe(e));
    return () => io.disconnect();
  }, []);

  /* ---------- files */
  const addFiles = (list: FileList | File[]) => {
    for (const file of Array.from(list)) {
      const id = uid();
      const base: FileRec = { id, name: file.name || "file", size: file.size, status: "hashing", progress: 0 };
      if (file.size === 0) {
        setFiles((f) => [{ ...base, status: "empty" }, ...f]);
        continue;
      }
      if (file.size > MAX_BYTES) {
        setFiles((f) => [{ ...base, status: "big" }, ...f]);
        continue;
      }
      setFiles((f) => [base, ...f]);
      const job = hashFile(file, (p) => setFiles((fs) => fs.map((x) => (x.id === id ? { ...x, progress: p } : x))));
      jobs.current.set(id, job);
      job.promise
        .then((hash) => {
          jobs.current.delete(id);
          const dup = filesRef.current.some((x) => x.id !== id && x.hash === hash && x.status === "done");
          setFiles((fs) => fs.map((x) => (x.id === id ? { ...x, status: dup ? "dup" : "done", progress: 1, hash } : x)));
          if (!dup) {
            blobs.current.set(id, file);
            setLog((l) => [...l, { id, kind: "file", date: todayIso(), platform: "", label: "", note: "", fileName: base.name, size: base.size, hash }]);
          }
        })
        .catch((e: Error) => {
          jobs.current.delete(id);
          setFiles((fs) => fs.map((x) => (x.id === id ? { ...x, status: e.message === "cancelled" ? "cancelled" : "error" } : x)));
        });
    }
  };
  const cancelFile = (id: string) => jobs.current.get(id)?.cancel();
  const removeFile = (id: string) => {
    jobs.current.get(id)?.cancel();
    blobs.current.delete(id);
    setFiles((f) => f.filter((x) => x.id !== id));
    setLog((l) => l.filter((x) => x.id !== id));
  };

  /* ---------- log */
  const removeEntry = (id: string) => {
    const idx = log.findIndex((e) => e.id === id);
    const entry = log[idx];
    if (!entry) return;
    setLog((l) => l.filter((e) => e.id !== id));
    showToast(tx(eui.removedToast, lang), () => {
      setLog((l) => {
        const next = [...l];
        next.splice(Math.min(idx, next.length), 0, entry);
        return next;
      });
      setToast(null);
    });
  };

  const clearAll = () => {
    jobs.current.forEach((j) => j.cancel());
    jobs.current.clear();
    blobs.current.clear();
    setTicked([]);
    setAge(null);
    setFiles([]);
    setLog([]);
    setExported(false);
    setConfirmClear(false);
    showToast(tx(eui.cleared, lang));
  };

  /* ---------- progress */
  const fpCount = files.filter((f) => f.status === "done").length;
  const doneSteps: Record<StepId, boolean> = { collect: ticked.length > 0, fingerprint: fpCount > 0, log: log.length > 0, export: exported };
  const n = (v: number) => v.toLocaleString(lang === "bn" ? "bn-BD" : "en");

  const tones = ["bg-mint", "bg-sun/50", "bg-peach", "bg-sage"];
  const counts: string[] = [
    ticked.length ? `${n(ticked.length)}${lang === "bn" ? "টি টিক" : " ticked"}` : tx(eui.statusNot, lang),
    fpCount ? `${n(fpCount)}${lang === "bn" ? "টি ফাইল" : fpCount === 1 ? " file" : " files"}` : tx(eui.statusNot, lang),
    log.length ? `${n(log.length)}${lang === "bn" ? "টি এন্ট্রি" : log.length === 1 ? " entry" : " entries"}` : tx(eui.statusNot, lang),
    exported ? tx(eui.done, lang) : log.length ? (lang === "bn" ? "প্রস্তুত" : "Ready") : tx(eui.statusNot, lang),
  ];
  const jump = (
    <nav aria-label={lang === "bn" ? "কিটের অংশ" : "Kit sections"}>
      <ul className="grid grid-cols-2 gap-2.5 md:grid-cols-4">
        {ids.map((id, i) => {
          const Icon = stepIcons[i];
          const on = active === id;
          const done = doneSteps[id];
          return (
            <motion.li key={id} initial={reduce ? false : { opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 + i * 0.06 }}>
              <button
                type="button"
                onClick={() => smoothScrollTo(`#ev-${id}`)}
                aria-current={on ? "true" : undefined}
                className={`group flex w-full items-center gap-2.5 rounded-2xl border p-2.5 text-left transition duration-300 hover:-translate-y-0.5 hover:shadow-lift ${tones[i]} ${on ? "border-teal/50 shadow-soft" : "border-line"}`}
              >
                <span className={`relative grid size-9 shrink-0 place-items-center rounded-xl shadow-soft transition-transform duration-300 group-hover:-rotate-6 ${done ? "bg-teal text-white" : "bg-white text-teal"}`}>
                  <Icon className="size-5" aria-hidden="true" />
                  {done && (
                    <span className="absolute -right-1.5 -top-1.5 grid size-5 place-items-center rounded-full bg-white text-teal shadow-soft">
                      <Check className="size-3" aria-hidden="true" />
                    </span>
                  )}
                </span>
                <span className="min-w-0">
                  <span className="block text-[11.5px] font-semibold text-muted">{n(i + 1)}</span>
                  <span className="block text-[13.5px] font-bold leading-tight text-heading">{tx(eui.steps[i].t, lang)}</span>
                  <span className="block truncate text-[12px] font-semibold text-teal" aria-live="polite">{counts[i]}</span>
                </span>
              </button>
            </motion.li>
          );
        })}
      </ul>
    </nav>
  );

  const guide = <DoDont />;

  const section = (id: StepId, i: number, title: string, sub: string, children: React.ReactNode) => (
    <motion.section
      id={`ev-${id}`}
      aria-labelledby={`ev-${id}-t`}
      initial={reduce ? false : { opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "0px 0px -80px 0px" }}
      transition={{ duration: 0.5 }}
      className="scroll-mt-32 pt-8"
    >
      <div className="mb-3 flex items-start gap-3">
        <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-teal text-[15px] font-bold text-white shadow-soft">{n(i + 1)}</span>
        <div>
          <h2 id={`ev-${id}-t`} className="text-[clamp(1.25rem,2.1vw,1.55rem)] font-bold leading-tight text-heading">{title}</h2>
          <p className="mt-0.5 max-w-2xl text-[13.5px] leading-snug text-muted">{sub}</p>
        </div>
      </div>
      {children}
    </motion.section>
  );

  return (
    <div className="pb-10">
      {/* ---------------- hero */}
      <section aria-labelledby="ev-title" className="relative isolate overflow-hidden">
        <div aria-hidden="true" className="absolute inset-0 -z-10 bg-linear-to-b from-cream-2 via-cream to-cream" />
        <HeroPrint animate={false} className="pointer-events-none absolute -right-24 -top-20 -z-10 w-[34rem] text-teal/[0.06]" />
        <HeroPrint animate={false} className="pointer-events-none absolute -bottom-32 -left-24 -z-10 w-[26rem] rotate-45 text-coral/[0.07]" />
        <div className="mx-auto grid max-w-384 items-center gap-6 px-4 pb-6 pt-6 sm:px-6 lg:grid-cols-[1.3fr_1fr] lg:px-10 lg:pb-6 lg:pt-8 xl:px-18">
          <div className="min-w-0">
            <motion.p initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="flex w-fit items-center gap-2 rounded-full bg-mint px-3 py-1 text-[13.5px] font-semibold text-teal">
              <Fingerprint className="size-4" aria-hidden="true" />
              {tx(eui.eyebrow, lang)}
            </motion.p>
            <motion.h1 id="ev-title" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05, duration: 0.5 }} className="mt-3 flex flex-wrap items-center gap-x-3 text-[clamp(1.9rem,4.4vw,3.2rem)] font-bold leading-[1.15] text-heading">
              <span className="inline-flex items-center gap-3">
                <span className="grid size-[1.15em] place-items-center rounded-2xl bg-mint">
                  <HeroPrint className="size-[0.85em] text-teal" />
                </span>
                {tx(eui.title, lang)}
              </span>
              <RotatingWords words={eui.titleWords.map((w) => tx(w, lang))} />
            </motion.h1>
            <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.15 }} className="mt-3 max-w-xl text-[16px] leading-relaxed text-muted">
              {tx(eui.sub, lang)}
            </motion.p>
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }} className="mt-5 flex flex-wrap items-center gap-3">
              <button type="button" onClick={() => smoothScrollTo("#ev-collect")} className="group inline-flex min-h-12 items-center gap-2 rounded-full bg-teal px-6 text-[15.5px] font-bold text-white shadow-[0_12px_26px_-12px_rgb(23_111_101/0.8)] transition hover:-translate-y-0.5 hover:bg-teal-600">
                <Sparkles className="size-4.5 text-sun" aria-hidden="true" />
                {tx(eui.start, lang)}
                <ArrowDown className="size-4.5 transition-transform group-hover:translate-y-0.5" aria-hidden="true" />
              </button>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-3 py-1.5 text-[13px] font-semibold text-teal-dark shadow-soft">
                <LockKeyhole className="size-4 text-teal" aria-hidden="true" />
                {tx(eui.badge, lang)}
              </span>
            </motion.div>
          </div>
          {/* the user's illustration with a fingerprint drawing in */}
          <motion.div initial={{ opacity: 0, scale: 0.94, rotate: -2 }} animate={{ opacity: 1, scale: 1, rotate: 0 }} transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }} className="relative mx-auto w-full max-w-[17rem] lg:max-w-[19rem]" aria-hidden="true">
            <div className="absolute inset-[6%] rounded-full bg-linear-to-br from-mint via-sage to-peach" />
            <div className="relative rotate-2 overflow-hidden rounded-[28px] border-[5px] border-white shadow-lift transition-transform duration-700 hover:rotate-0">
              <Image src="/illustrations/resources/writing.webp" alt="" width={770} height={868} priority sizes="(min-width:1024px) 384px, 80vw" className="h-auto w-full" />
            </div>
            <div className={`absolute -bottom-5 -left-5 grid size-24 place-items-center rounded-[26px] bg-white shadow-lift ${reduce ? "" : "animate-float-slow"}`}>
              <HeroPrint className="size-16 text-teal" />
            </div>
            <div className={`absolute -right-3 top-6 flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-[12.5px] font-bold text-teal shadow-lift ${reduce ? "" : "animate-float"}`}>
              <LockKeyhole className="size-3.5" aria-hidden="true" />
              {lang === "bn" ? "শুধু আপনার ডিভাইসে" : "Only on your device"}
            </div>
          </motion.div>
        </div>
      </section>

      {/* ---------------- main */}
      <div className="mx-auto max-w-384 px-4 sm:px-6 lg:px-10 xl:px-18">
        {!online && (
          <p className="mb-3 flex items-center gap-2 rounded-2xl bg-sun/60 px-4 py-2.5 text-[13.5px] font-semibold text-teal-dark" role="status">
            <WifiOff className="size-4" aria-hidden="true" />
            {tx(eui.offline, lang)}
          </p>
        )}
        <div className="pt-2">{jump}</div>

        <div ref={gridRef} className="mt-1 grid gap-6 lg:grid-cols-[minmax(0,1fr)_17rem]">
          <div className="min-w-0">
            {/* mobile: collapsible guidance */}
            <div className="mt-4 lg:hidden">
              <button type="button" onClick={() => setGuideOpen((v) => !v)} aria-expanded={guideOpen} className="flex min-h-12 w-full items-center justify-between rounded-2xl border border-line bg-white px-4 text-[14px] font-bold text-teal shadow-soft">
                {lang === "bn" ? (guideOpen ? "করুন ও করবেন না — লুকান" : "করুন ও করবেন না") : guideOpen ? "Do and don't — hide" : "Do and don't"}
                <ChevronDown className={`size-5 transition-transform ${guideOpen ? "rotate-180" : ""}`} aria-hidden="true" />
              </button>
              <AnimatePresence initial={false}>
                {guideOpen && (
                  <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden pt-3">
                    {guide}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {section("collect", 0, tx(eui.collectTitle, lang), tx(eui.collectSub, lang),
              <Collect ticked={ticked} toggle={(id) => setTicked((t) => (t.includes(id) ? t.filter((x) => x !== id) : [...t, id]))} byId={byId} age={age} setAge={setAge} />)}
            {section("fingerprint", 1, tx(eui.fpTitle, lang), tx(eui.fpSub, lang),
              <div className="grid gap-4">
                <Files files={files} supported={supported} onAdd={addFiles} onCancel={cancelFile} onRemove={removeFile} />
                <Verify files={files} supported={supported} />
              </div>)}
            {section("log", 2, tx(eui.logTitle, lang), tx(eui.logSub, lang),
              <EvidenceLog entries={log} fileCount={fpCount} tickCount={ticked.length} onAdd={(e) => setLog((l) => [...l, { ...e, id: uid() }])} onUpdate={(id, p) => setLog((l) => l.map((x) => (x.id === id ? { ...x, ...p } : x)))} onRemove={removeEntry} />)}
            {section("export", 3, tx(eui.exportTitle, lang), tx(eui.exportSub, lang),
              <ExportArea entries={log} files={files} getFile={(id) => blobs.current.get(id)} onExported={() => setExported(true)} />)}

            <div className="mt-6 flex justify-center">
              <button type="button" onClick={() => setConfirmClear(true)} className="inline-flex min-h-12 items-center gap-2 rounded-full border border-line bg-white px-5 text-[14px] font-semibold text-muted shadow-soft hover:bg-sage hover:text-teal">
                <Trash2 className="size-4.5" aria-hidden="true" />
                {tx(eui.clearAll, lang)}
              </button>
            </div>
          </div>

          <aside className="hidden lg:block" aria-label={lang === "bn" ? "করুন ও করবেন না" : "Do and don't"}>
            <div style={{ marginTop: asideTop, minHeight: asideEnd > asideTop ? asideEnd - asideTop : undefined }} className="flex flex-col justify-between gap-3">
              {guide}
              <ProgressCard ticks={ticked.length} files={fpCount} entries={log.length} exported={exported} />
              <WhatIsFingerprint />
              <TalkToBondhu />
              <HelpRows byId={byId} />
              <GoodScreenshot />
              <NotAlone />
              <PrivacyTips />
              <WhatNext />
              <KeepItSafe />
            </div>
          </aside>
        </div>
      </div>

      <Sheet open={confirmClear} onClose={() => setConfirmClear(false)} title={tx(eui.clearAll, lang)} side="center">
        <p className="text-[15px] leading-relaxed text-ink">{tx(eui.clearConfirm, lang)}</p>
        <div className="mt-4 flex flex-wrap gap-2">
          <button type="button" data-autofocus onClick={() => setConfirmClear(false)} className="min-h-12 rounded-full border border-line bg-white px-5 text-[14.5px] font-semibold text-teal">
            {tx(eui.no, lang)}
          </button>
          <button type="button" onClick={clearAll} className="inline-flex min-h-12 items-center gap-1.5 rounded-full bg-teal px-5 text-[14.5px] font-bold text-white">
            <Trash2 className="size-4.5" aria-hidden="true" />
            {tx(eui.yes, lang)}
          </button>
        </div>
      </Sheet>

      {/* toast */}
      <div className="pointer-events-none fixed inset-x-0 bottom-4 z-[70] flex justify-center px-4" style={{ paddingBottom: "env(safe-area-inset-bottom)" }}>
        <AnimatePresence>
          {toast && (
            <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 16 }} role="status" className="pointer-events-auto flex items-center gap-3 rounded-full bg-heading px-4 py-2 text-[13.5px] font-semibold text-white shadow-lift">
              {toast.text}
              {toast.undo && (
                <button type="button" onClick={toast.undo} className="min-h-10 rounded-full bg-white/15 px-3 font-bold text-sun hover:bg-white/25">
                  {tx(eui.undo, lang)}
                </button>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}


const dos: Bi[] = [
  { bn: "মূল মেসেজ ও পোস্ট রেখে দিন", en: "Keep the original messages and posts" },
  { bn: "তারিখ ও সময় লিখে রাখুন", en: "Write down dates and times" },
  { bn: "লিংক কপি করে রাখুন", en: "Copy the links" },
  { bn: "কপি আলাদা নিরাপদ জায়গায় রাখুন", en: "Keep a copy somewhere safe" },
  { bn: "বিশ্বস্ত কাউকে জানান", en: "Tell someone you trust" },
];
const donts: Bi[] = [
  { bn: "রাগ বা ভয়ে কিছু মুছে ফেলবেন না", en: "Don't delete things in fear or anger" },
  { bn: "অন্তরঙ্গ ছবি নিজে আর কাউকে পাঠাবেন না", en: "Don't forward intimate images yourself" },
  { bn: "যে হয়রানি করছে, তার মুখোমুখি একা হবেন না", en: "Don't confront the person alone" },
  { bn: "নিজেকে ঝুঁকিতে ফেলে প্রমাণ খুঁজবেন না", en: "Don't put yourself at risk for evidence" },
];

/** "Do / Don't" — Pashe Thakbo's general advice for keeping evidence safely. */
function DoDont() {
  const lang = useLang();
  const list = (items: Bi[], ok: boolean) => (
    <ul className="mt-2 space-y-1.5">
      {items.map((x, i) => (
        <motion.li
          key={x.en}
          initial={{ opacity: 0, x: ok ? -8 : 8 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true }}
          transition={{ delay: i * 0.06 }}
          className="flex items-start gap-2 text-[13px] leading-snug text-ink"
        >
          <span className={`mt-0.5 grid size-5 shrink-0 place-items-center rounded-full ${ok ? "bg-teal text-white" : "bg-coral text-white"}`}>
            {ok ? <Check className="size-3" aria-hidden="true" /> : <X className="size-3" aria-hidden="true" />}
          </span>
          {tx(x, lang)}
        </motion.li>
      ))}
    </ul>
  );
  return (
    <div className="overflow-hidden rounded-2xl border border-line bg-white shadow-soft">
      <div className="bg-mint/70 p-3.5">
        <p className="flex items-center gap-1.5 text-[14px] font-bold text-teal-dark">
          <ThumbsUp className="size-4 text-teal" aria-hidden="true" />
          {lang === "bn" ? "করুন" : "Do"}
        </p>
        {list(dos, true)}
      </div>
      <div className="bg-peach p-3.5">
        <p className="flex items-center gap-1.5 text-[14px] font-bold text-teal-dark">
          <Ban className="size-4 text-coral" aria-hidden="true" />
          {lang === "bn" ? "করবেন না" : "Don't"}
        </p>
        {list(donts, false)}
      </div>
      <p className="border-t border-line px-3.5 py-2 text-[11px] text-muted">{lang === "bn" ? "পাশে থাকবো দলের সাধারণ পরামর্শ" : "General advice from the Pashe Thakbo team"}</p>
    </div>
  );
}

/* ------------------------------------------------------------------ side cards */

const side = "rounded-2xl border border-line p-3 shadow-soft";

/** Live summary of this visit — memory only. */
function ProgressCard({ ticks, files, entries, exported }: { ticks: number; files: number; entries: number; exported: boolean }) {
  const lang = useLang();
  const n = (v: number) => v.toLocaleString(lang === "bn" ? "bn-BD" : "en");
  const done = [ticks > 0, files > 0, entries > 0, exported].filter(Boolean).length;
  const R = 22;
  const C = 2 * Math.PI * R;
  const rows: [string, number][] = [
    [lang === "bn" ? "টিক দেওয়া কাজ" : "Ticked items", ticks],
    [lang === "bn" ? "ছাপসহ ফাইল" : "Fingerprinted files", files],
    [lang === "bn" ? "লগের এন্ট্রি" : "Log entries", entries],
  ];
  return (
    <div className={`${side} bg-white`}>
      <div className="flex items-center gap-3">
        <div className="relative grid size-14 shrink-0 place-items-center">
          <svg viewBox="0 0 56 56" className="absolute inset-0 -rotate-90" aria-hidden="true">
            <circle cx="28" cy="28" r={R} fill="none" strokeWidth="5" className="stroke-sage" />
            <motion.circle cx="28" cy="28" r={R} fill="none" strokeWidth="5" strokeLinecap="round" className="stroke-teal" strokeDasharray={C} initial={false} animate={{ strokeDashoffset: C * (1 - done / 4) }} transition={{ duration: 0.6 }} />
          </svg>
          <span className="text-[12.5px] font-bold text-teal-dark">{n(done)}/{n(4)}</span>
        </div>
        <div>
          <p className="text-[14px] font-bold text-heading">{lang === "bn" ? "আপনার অগ্রগতি" : "Your progress"}</p>
          <p className="text-[11.5px] text-muted">{lang === "bn" ? "শুধু এই পাতায়, কোথাও সেভ হয় না" : "Only on this page, never saved"}</p>
        </div>
      </div>
      <ul className="mt-2.5 space-y-1">
        {rows.map(([label, v]) => (
          <li key={label} className="flex items-center justify-between rounded-xl bg-cream-2 px-2.5 py-1.5 text-[12.5px]">
            <span className="text-ink">{label}</span>
            <motion.span key={v} initial={{ scale: 1.3, opacity: 0.4 }} animate={{ scale: 1, opacity: 1 }} className="font-bold text-teal">
              {n(v)}
            </motion.span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Short explainer of what a fingerprint is. */
function WhatIsFingerprint() {
  const lang = useLang();
  return (
    <div className={`${side} bg-linear-to-br from-mint to-cream-2`}>
      <div className="flex items-start gap-3">
        <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-white shadow-soft">
          <HeroPrint className="size-10 text-teal" />
        </span>
        <div>
          <p className="text-[14px] font-bold text-heading">{lang === "bn" ? "ডিজিটাল ছাপ কী?" : "What is a fingerprint?"}</p>
          <p className="mt-0.5 text-[12.5px] leading-snug text-ink/80">
            {lang === "bn"
              ? "প্রতিটি ফাইলের একটি অনন্য সংকেত। ফাইলে একটি বিন্দুও বদলালে ছাপ পুরো বদলে যায় — তাই পরে দেখানো যায় যে ফাইলটি অপরিবর্তিত।"
              : "A unique code for each file. Change even one dot and the fingerprint changes completely — so you can show later the file is unchanged."}
          </p>
        </div>
      </div>
      <button type="button" onClick={() => smoothScrollTo("#ev-fingerprint")} className="mt-2.5 inline-flex min-h-10 items-center gap-1 rounded-full bg-white px-3 text-[12.5px] font-semibold text-teal shadow-soft hover:bg-sage">
        {lang === "bn" ? "ছাপ তৈরি করুন" : "Make a fingerprint"}
        <ArrowRight className="size-3.5" aria-hidden="true" />
      </button>
    </div>
  );
}

/** A gentle way into the chat. */
function TalkToBondhu() {
  const lang = useLang();
  return (
    <div className={`${side} bg-peach`}>
      <div className="flex items-center gap-3">
        <span className="rounded-full bg-white p-1 shadow-soft">
          <BondhuFace size={44} warm />
        </span>
        <p className="text-[13.5px] font-bold leading-snug text-heading">{lang === "bn" ? "কোথা থেকে শুরু করবেন বুঝতে পারছেন না?" : "Not sure where to start?"}</p>
      </div>
      <p className="mt-1.5 text-[12.5px] leading-snug text-ink/80">{lang === "bn" ? "বন্ধু মন দিয়ে শুনবে আর আপনার জন্য ছোট একটি পরিকল্পনা দেখাবে।" : "Bondhu will listen and show a small plan for you."}</p>
      <Link href={routes.assistant} className="group mt-2.5 inline-flex min-h-10 items-center gap-1.5 rounded-full bg-teal px-3.5 text-[12.5px] font-bold text-white transition hover:bg-teal-600">
        {lang === "bn" ? "বন্ধুর সাথে কথা বলুন" : "Talk to Bondhu"}
        <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
      </Link>
    </div>
  );
}

/** Two verified services, as slim rows (numbers and links only from the library). */
function HelpRows({ byId }: { byId: (id: string) => Resource | undefined }) {
  const lang = useLang();
  const list = ["guide-pcsw", "nlaso"].map(byId).filter((r): r is Resource => !!r);
  if (!list.length) return null;
  return (
    <div className={`${side} bg-white`}>
      <p className="text-[13.5px] font-bold text-heading">{lang === "bn" ? "যাচাই করা সহায়তা" : "Checked help"}</p>
      <ul className="mt-2 space-y-2">
        {list.map((r) => {
          const tel = r.phone?.replace(/[^\d+]/g, "");
          const url = r.actionUrl ?? r.source?.url;
          return (
            <li key={r.id} className="rounded-xl bg-cream-2 p-2.5">
              <p className="text-[12.5px] font-semibold leading-snug text-heading">{tx(r.title, lang)}</p>
              <div className="mt-1.5 flex flex-wrap items-center gap-2">
                {tel ? (
                  <a href={`tel:${tel}`} className="inline-flex min-h-9 items-center gap-1 rounded-full bg-teal px-3 text-[12px] font-bold text-white">
                    <Phone className="size-3.5" aria-hidden="true" />
                    {r.phone}
                  </a>
                ) : url ? (
                  <a href={url} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-9 items-center gap-1 rounded-full bg-teal px-3 text-[12px] font-bold text-white">
                    <ExternalLink className="size-3.5" aria-hidden="true" />
                    {lang === "bn" ? "অফিসিয়াল পাতা" : "Official page"}
                  </a>
                ) : null}
                {r.source && (
                  <a href={r.source.url} target="_blank" rel="noopener noreferrer" className="text-[11px] text-teal underline-offset-2 hover:underline">
                    {lang === "bn" ? "সূত্র" : "Source"}
                  </a>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** A tiny phone mock-up: what a useful screenshot shows. */
function GoodScreenshot() {
  const lang = useLang();
  const bn = lang === "bn";
  const parts: { Icon: LucideIcon; label: string; row: React.ReactNode }[] = [
    { Icon: Clock3, label: bn ? "তারিখ ও সময়" : "Date and time", row: <span className="h-1.5 w-10 rounded-full bg-teal/40" /> },
    { Icon: UserRound, label: bn ? "প্রেরকের নাম বা আইডি" : "Sender's name or ID", row: <span className="h-1.5 w-14 rounded-full bg-coral/60" /> },
    { Icon: MessageSquare, label: bn ? "পুরো মেসেজ" : "The whole message", row: <span className="h-6 w-full rounded-lg bg-sage" /> },
  ];
  return (
    <div className={`${side} bg-white`}>
      <p className="flex items-center gap-1.5 text-[13.5px] font-bold text-heading">
        <Smartphone className="size-4 text-teal" aria-hidden="true" />
        {bn ? "ভালো স্ক্রিনশটে যা থাকে" : "What a good screenshot shows"}
      </p>
      <div className="mt-2.5 flex items-center gap-3">
        <div className="w-20 shrink-0 rounded-[14px] border-[3px] border-heading bg-cream-2 p-1.5" aria-hidden="true">
          <div className="space-y-1.5">
            {parts.map((x) => (
              <div key={x.label} className="flex">{x.row}</div>
            ))}
            <span className="block h-4 w-3/4 rounded-lg bg-mint" />
          </div>
        </div>
        <ul className="space-y-1.5">
          {parts.map((x, i) => (
            <motion.li key={x.label} initial={{ opacity: 0, x: 6 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.08 }} className="flex items-center gap-1.5 text-[12px] leading-snug text-ink">
              <x.Icon className="size-3.5 shrink-0 text-teal" aria-hidden="true" />
              {x.label}
            </motion.li>
          ))}
        </ul>
      </div>
      <p className="mt-2 text-[11.5px] text-muted">{bn ? "পুরো স্ক্রিন ধরুন — অংশ কেটে নেবেন না।" : "Capture the whole screen — don't crop."}</p>
    </div>
  );
}

/** Reassurance with one of the site's illustrations. */
function NotAlone() {
  const lang = useLang();
  return (
    <div className={`${side} overflow-hidden bg-sun/40 p-0`}>
      <div className="p-2 pb-0">
        <Image src="/illustrations/resources/path.webp" alt="" width={721} height={595} sizes="220px" className="mx-auto h-auto w-4/5 rounded-xl" />
      </div>
      <div className="p-3.5">
        <p className="text-[14px] font-bold text-heading">{lang === "bn" ? "আপনি একা নন" : "You are not alone"}</p>
        <p className="mt-0.5 text-[12.5px] leading-snug text-ink/80">
          {lang === "bn" ? "যতটুকু পারেন, ততটুকুই যথেষ্ট। চাইলে একটু বিরতি নিয়ে পরে আবার শুরু করুন।" : "Whatever you can do is enough. Take a break and come back later if you need to."}
        </p>
      </div>
    </div>
  );
}

/** Small device-privacy reminders. */
function PrivacyTips() {
  const lang = useLang();
  const bn = lang === "bn";
  const tips: { Icon: LucideIcon; t: string }[] = [
    { Icon: FolderPen, t: bn ? "ফোল্ডার ও ফাইলের নাম সাধারণ রাখুন" : "Give folders and files ordinary names" },
    { Icon: LockKeyhole, t: bn ? "ফোনে পাসওয়ার্ড বা লক দিন" : "Use a password or lock on your phone" },
    { Icon: EyeOff, t: bn ? "শেয়ার করা ডিভাইসে কাজ শেষে পাতা বন্ধ করুন" : "Close the page when done on a shared device" },
    { Icon: Keyboard, t: bn ? "Esc চাপলে সাথে সাথে পাতা বদলে যায়" : "Press Esc to leave instantly" },
  ];
  return (
    <div className={`${side} bg-sage`}>
      <p className="text-[13.5px] font-bold text-heading">{bn ? "নিজের ডিভাইস নিরাপদ রাখুন" : "Keep your device safe"}</p>
      <ul className="mt-2 space-y-1.5">
        {tips.map((x) => (
          <li key={x.t} className="flex items-start gap-2 text-[12.5px] leading-snug text-ink">
            <span className="grid size-6 shrink-0 place-items-center rounded-lg bg-white text-teal">
              <x.Icon className="size-3.5" aria-hidden="true" />
            </span>
            <span className="pt-0.5">{x.t}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Where an exported copy can be used — the choice is always the visitor's. */
function WhatNext() {
  const lang = useLang();
  const bn = lang === "bn";
  const items: { Icon: LucideIcon; t: string; href: string; tone: string }[] = [
    { Icon: Flag, t: bn ? "প্ল্যাটফর্মে রিপোর্ট" : "Report on the platform", href: `${routes.resources}#platforms`, tone: "bg-mint" },
    { Icon: Scale, t: bn ? "বিনামূল্যে আইনি পরামর্শ" : "Free legal advice", href: `${routes.legal}#aid-title`, tone: "bg-sun/50" },
    { Icon: FileText, t: bn ? "অভিযোগের খসড়া" : "Complaint draft", href: `${routes.legal}#draft-title`, tone: "bg-peach" },
  ];
  return (
    <div className={`${side} bg-white`}>
      <p className="text-[13.5px] font-bold text-heading">{bn ? "কপি দিয়ে কী করতে পারেন?" : "What can you do with a copy?"}</p>
      <p className="mt-0.5 text-[12px] text-muted">{bn ? "যেটা চান, যখন চান — সিদ্ধান্ত আপনার।" : "Whatever you choose, whenever — your decision."}</p>
      <ul className="mt-2.5 space-y-1.5">
        {items.map((x, i) => (
          <motion.li key={x.href} initial={{ opacity: 0, y: 6 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.07 }}>
            <Link href={x.href} className={`group flex min-h-11 items-center gap-2.5 rounded-xl px-2.5 text-[12.5px] font-semibold text-teal-dark transition hover:-translate-y-0.5 hover:shadow-soft ${x.tone}`}>
              <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-white text-teal">
                <x.Icon className="size-3.5" aria-hidden="true" />
              </span>
              <span className="flex-1">{x.t}</span>
              <ArrowRight className="size-3.5 text-teal transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
            </Link>
          </motion.li>
        ))}
      </ul>
    </div>
  );
}

/** Where to keep the downloaded file. */
function KeepItSafe() {
  const lang = useLang();
  const bn = lang === "bn";
  const tips: { Icon: LucideIcon; t: string }[] = [
    { Icon: HardDrive, t: bn ? "নিজের অন্য ডিভাইস বা বিশ্বস্ত কারও কাছে একটি কপি" : "A copy on another device of yours or with someone you trust" },
    { Icon: Share2, t: bn ? "পাঠানোর আগে ভাবুন — কাকে, কেন দিচ্ছেন" : "Before sending, think — to whom, and why" },
    { Icon: EyeOff, t: bn ? "শেয়ার করা ফোনের ‘ডাউনলোড’ ফোল্ডার থেকে সরিয়ে রাখুন" : "Move it out of a shared phone's Downloads folder" },
  ];
  return (
    <div className={`${side} overflow-hidden bg-mint/60 p-0`}>
      <div className="p-2 pb-0">
        <Image src="/illustrations/resources/library.webp" alt="" width={738} height={569} sizes="220px" className="mx-auto h-auto w-4/5 rounded-xl" />
      </div>
      <div className="p-3.5">
        <p className="text-[14px] font-bold text-heading">{bn ? "ফাইলটি নিরাপদে রাখুন" : "Keep the file safe"}</p>
        <ul className="mt-1.5 space-y-1.5">
          {tips.map((x) => (
            <li key={x.t} className="flex items-start gap-2 text-[12.5px] leading-snug text-ink">
              <x.Icon className="mt-0.5 size-3.5 shrink-0 text-teal" aria-hidden="true" />
              {x.t}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
