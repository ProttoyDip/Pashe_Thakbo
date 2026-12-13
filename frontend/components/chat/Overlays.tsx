"use client";

import { Download, LogOut, Phone, ShieldCheck, Trash2, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useTranslations } from "next-intl";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { tx, useLang } from "@/components/resources/shared";
import { useReducedMotionSafe } from "@/hooks/useReducedMotionSafe";
import { typeMeta } from "@/lib/chat/copy";
import type { PlanStep, Need } from "@/lib/chat/plan";
import type { AbuseType, CrisisKind, StepStatus } from "@/lib/chat/types";
import { crisisUi, endUi, privacy, ui } from "@/lib/chat/ui";
import { emergencyContacts } from "@/lib/emergency";
import { quickExit } from "@/lib/quickExit";
import { lockScroll } from "@/lib/smoothScroll";
import { useChatData } from "./data";
import { digits } from "@/lib/i18n/digits";

/* ------------------------------------------------------------------ sheet / dialog */

/** Open sheets, innermost last: only the top one handles Esc and Tab (a confirm can open inside the chat panel). */
const openSheets: object[] = [];

/**
 * Accessible modal: bottom sheet on mobile, side panel (or centred card) on desktop.
 * Focus moves in and is restored on close; Tab is trapped; Escape closes the dialog and calls
 * preventDefault so the global Esc quick-exit isn't triggered.
 */
export function Sheet({ open, onClose, title, children, side = "right", wide = false, bare = false, actions }: { open: boolean; onClose: () => void; title: string; children: ReactNode; side?: "right" | "center"; wide?: boolean; /** children manage their own scrolling (the chat panel) */ bare?: boolean; /** extra header buttons, before close */ actions?: ReactNode }) {
  const lang = useLang();
  const reduce = useReducedMotionSafe();
  const ref = useRef<HTMLDivElement>(null);
  const id = useId();
  const close = useRef(onClose);
  useEffect(() => {
    close.current = onClose;
  });
  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    const me = {};
    openSheets.push(me);
    lockScroll(true);
    const t = setTimeout(() => (ref.current?.querySelector<HTMLElement>("[data-autofocus]") ?? ref.current?.querySelector<HTMLElement>("button, a, input, textarea"))?.focus(), 30);
    const onKey = (e: KeyboardEvent) => {
      if (openSheets.at(-1) !== me) return;
      if (e.key === "Escape") {
        e.preventDefault();
        close.current();
      }
      if (e.key === "Tab" && ref.current) {
        const f = [...ref.current.querySelectorAll<HTMLElement>("button:not([disabled]), a[href], input, textarea, select, [tabindex='0']")];
        if (!f.length) return;
        const first = f[0];
        const last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      clearTimeout(t);
      document.removeEventListener("keydown", onKey);
      openSheets.splice(openSheets.indexOf(me), 1);
      if (!openSheets.length) lockScroll(false);
      prev?.focus?.();
    };
  }, [open]);

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[60] flex items-end justify-center sm:items-stretch sm:justify-end" role="presentation">
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 bg-heading/40 backdrop-blur-[2px]" onClick={onClose} />
          <motion.div
            ref={ref}
            role="dialog"
            aria-modal="true"
            aria-labelledby={id}
            initial={reduce ? { opacity: 0 } : side === "right" ? { y: 40, opacity: 0 } : { scale: 0.96, opacity: 0 }}
            animate={{ y: 0, x: 0, scale: 1, opacity: 1 }}
            exit={reduce ? { opacity: 0 } : { y: 40, opacity: 0 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            className={`relative flex max-h-[88dvh] w-full flex-col overflow-hidden rounded-t-[28px] bg-cream shadow-lift sm:max-h-none sm:rounded-none sm:rounded-l-[28px] ${
              side === "center" ? "sm:m-auto sm:max-h-[86dvh] sm:max-w-lg sm:rounded-[28px]" : wide ? "sm:max-w-xl" : "sm:max-w-md"
            }`}
            style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
          >
            <div className="flex items-center justify-between gap-2 border-b border-line bg-white px-5 py-3">
              <span aria-hidden="true" className="absolute left-1/2 top-1.5 h-1 w-10 -translate-x-1/2 rounded-full bg-line sm:hidden" />
              <h2 id={id} className="min-w-0 flex-1 text-[17px] font-bold text-heading">{title}</h2>
              {actions}
              <button type="button" onClick={onClose} className="grid size-11 place-items-center rounded-full text-muted hover:bg-sage hover:text-teal" aria-label={tx(privacy.close, lang)}>
                <X className="size-5" aria-hidden="true" />
              </button>
            </div>
            {bare ? (
              <div className="flex min-h-0 flex-1 flex-col">{children}</div>
            ) : (
              <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-5" data-lenis-prevent>
                {children}
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

/* ------------------------------------------------------------------ privacy */

export function PrivacyContent({ remote }: { remote: boolean }) {
  const lang = useLang();
  return (
    <div className="space-y-3">
      <ul className="space-y-2">
        {privacy.items.map((p) => (
          <li key={p.en} className="flex gap-2.5 rounded-2xl bg-white p-3 text-[14px] leading-relaxed text-ink">
            <ShieldCheck className="mt-0.5 size-4.5 shrink-0 text-teal" aria-hidden="true" />
            {tx(p, lang)}
          </li>
        ))}
      </ul>
      {remote && <p className="rounded-2xl bg-sun/40 p-3 text-[13.5px] leading-relaxed text-teal-dark">{tx(privacy.remote, lang)}</p>}
      <p className="text-[12.5px] leading-relaxed text-muted">{tx(privacy.hosting, lang)}</p>
    </div>
  );
}

/* ------------------------------------------------------------------ crisis */

/**
 * Crisis mode REPLACES the chat: plain, still, large call buttons, verified numbers only.
 * No animation, no illustration. Nothing is dialled automatically.
 */
export function CrisisScreen({ kind, onSafe }: { kind: CrisisKind; onSafe: () => void }) {
  const lang = useLang();
  const t = useTranslations();
  const { byId } = useChatData();
  const ref = useRef<HTMLHeadingElement>(null);
  useEffect(() => ref.current?.focus(), []);
  const lines: { key: string; label: string; display: string; tel: string }[] = emergencyContacts.filter((c) => c.id === "999" || c.id === "109" || c.id === "1098").map((c) => ({ key: c.id as string, label: t(`emergencyNumbers.${c.id}`), display: c.display, tel: c.tel }));
  const kpr = byId("care-counselling");
  if (kpr?.phone) {
    const line = { key: "kpr", label: tx(crisisUi.kpr, lang), display: kpr.phone, tel: kpr.phone.replace(/[^\d+]/g, "") };
    if (kind === "selfharm") lines.splice(1, 0, line);
    else lines.push(line);
  }
  return (
    <section aria-labelledby="crisis-title" className="mx-auto w-full max-w-xl px-4 py-8">
      <h1 id="crisis-title" ref={ref} tabIndex={-1} className="text-[clamp(1.6rem,4vw,2.2rem)] font-bold leading-tight text-heading outline-none focus:outline-none focus-visible:outline-none">
        {tx(crisisUi.title, lang)}
      </h1>
      <p className="mt-3 text-[17px] leading-relaxed text-ink">{tx(kind === "selfharm" ? crisisUi.selfharm : crisisUi.body, lang)}</p>
      <ul className="mt-6 space-y-3">
        {lines.map((l, i) => (
          <li key={l.key}>
            <a href={`tel:${l.tel}`} className={`flex min-h-16 items-center gap-4 rounded-2xl border-2 px-5 py-3 ${i === 0 ? "border-danger bg-danger text-white" : "border-line bg-white text-heading"}`}>
              <Phone className="size-6 shrink-0" aria-hidden="true" />
              <span className="min-w-0 flex-1">
                <span className="block text-[24px] font-bold leading-none tracking-wide">{l.display}</span>
                <span className={`mt-1 block text-[14.5px] ${i === 0 ? "text-white/90" : "text-muted"}`}>{l.label}</span>
              </span>
              <span className={`rounded-full px-3 py-1 text-[14px] font-bold ${i === 0 ? "bg-white text-danger" : "bg-sage text-teal"}`}>{tx(crisisUi.call, lang)}</span>
            </a>
          </li>
        ))}
      </ul>
      <p className="mt-4 rounded-2xl bg-white p-3 text-[14px] leading-relaxed text-muted">{tx(crisisUi.noAuto, lang)}</p>
      <div className="mt-6 flex flex-wrap gap-3">
        <button type="button" onClick={onSafe} className="min-h-12 rounded-full bg-teal px-5 text-[15px] font-bold text-white">
          {tx(crisisUi.safe, lang)}
        </button>
        <button type="button" onClick={quickExit} className="inline-flex min-h-12 items-center gap-2 rounded-full border border-danger/30 bg-peach px-5 text-[15px] font-semibold text-danger">
          <LogOut className="size-4.5" aria-hidden="true" />
          {lang === "bn" ? "দ্রুত বের হন" : "Quick exit"}
        </button>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ end of session */

type EndProps = {
  steps: PlanStep[];
  status: Partial<Record<Need, StepStatus>>;
  types: AbuseType[];
  onClear: () => void;
  onBack: () => void;
};

function planText(steps: PlanStep[], status: EndProps["status"], types: AbuseType[], discreet: boolean, lang: "bn" | "en", byId: ReturnType<typeof useChatData>["byId"], contacts: { label: string; phone: string }[]) {
  const L: string[] = [];
  const mark = (s: StepStatus | undefined) => (s === "done" ? "[x]" : s === "skipped" ? "[-]" : "[ ]");
  L.push(discreet ? (lang === "bn" ? "আমার করণীয় তালিকা" : "My to-do list") : tx(ui.planTitle, lang));
  L.push(new Date().toLocaleDateString(lang === "bn" ? "bn-BD" : "en-GB"));
  if (!discreet && types.length) L.push("", types.map((t) => tx(typeMeta[t].title, lang)).join(", "));
  L.push("");
  steps.forEach((s, i) => {
    const r = byId(s.resId);
    L.push(`${mark(status[s.id])} ${(i + 1).toLocaleString(lang === "bn" ? "bn-BD" : "en")}. ${tx(s.title, lang)}`);
    if (!discreet) L.push(`    ${tx(s.body, lang)}`);
    if (r?.source) L.push(`    ${lang === "bn" ? "সূত্র" : "Source"}: ${r.source.url}${r.checkedOn ? ` (${r.checkedOn})` : ""}`);
  });
  if (contacts.length) {
    L.push("", tx(endUi.contacts, lang));
    contacts.forEach((c) => L.push(`  ${c.label}: ${c.phone}`));
  }
  return L.join("\n");
}

function StepList({ title, items, lang }: { title: string; items: PlanStep[]; lang: "bn" | "en" }) {
  return (
    <div className="rounded-2xl bg-white p-3">
      <h3 className="text-[13.5px] font-bold text-teal-dark">{title}</h3>
      {items.length ? (
        <ul className="mt-1 space-y-0.5 text-[13.5px] text-ink">
          {items.map((s) => (
            <li key={s.id}>• {tx(s.title, lang)}</li>
          ))}
        </ul>
      ) : (
        <p className="mt-1 text-[13px] text-muted">{tx(endUi.none, lang)}</p>
      )}
    </div>
  );
}

export function EndSession({ steps, status, types, onClear, onBack }: EndProps) {
  const lang = useLang();
  const t = useTranslations();
  const { byId } = useChatData();
  const [ask, setAsk] = useState(false);
  const [discreet, setDiscreet] = useState(true);
  const [saved, setSaved] = useState(false);
  const done = steps.filter((s) => status[s.id] === "done");
  const skipped = steps.filter((s) => status[s.id] === "skipped");
  const left = steps.filter((s) => !status[s.id] || status[s.id] === "todo");
  const contacts = [
    ...emergencyContacts.filter((c) => c.id === "999" || c.id === "109").map((c) => ({ label: t(`emergencyNumbers.${c.id}`), phone: c.display })),
    ...["nlaso", "care-counselling"].map(byId).filter((r): r is NonNullable<typeof r> => !!r?.phone).map((r) => ({ label: tx(r.title, lang), phone: r.phone! })),
  ];

  const download = () => {
    const blob = new Blob([planText(steps, status, types, discreet, lang, byId, contacts)], { type: "text/plain;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = discreet ? "notes.txt" : "plan.txt";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    setSaved(true);
    setAsk(false);
  };


  return (
    <div className="space-y-4">
      <div>
        <p className="text-[22px] font-bold leading-snug text-heading">{tx(endUi.title, lang)}</p>
        <p className="mt-1 text-[14.5px] text-muted">{tx(endUi.sub, lang)}</p>
      </div>
      {steps.length > 0 && (
        <div className="grid gap-2 sm:grid-cols-3">
          <StepList lang={lang} title={tx(endUi.completed, lang)} items={done} />
          <StepList lang={lang} title={tx(endUi.skipped, lang)} items={skipped} />
          <StepList lang={lang} title={tx(endUi.remaining, lang)} items={left} />
        </div>
      )}
      <div className="rounded-2xl bg-white p-3">
        <h3 className="text-[13.5px] font-bold text-teal-dark">{tx(endUi.contacts, lang)}</h3>
        <ul className="mt-2 grid gap-1.5 sm:grid-cols-2">
          {contacts.map((c) => (
            <li key={c.label}>
              <a href={`tel:${c.phone.replace(/[^\d+]/g, "")}`} className="flex min-h-11 items-center justify-between gap-2 rounded-xl bg-sage px-3 text-[13px] font-semibold text-teal-dark hover:bg-mint">
                <span className="min-w-0 truncate">{c.label}</span>
                <span className="shrink-0 font-bold text-teal">{digits(c.phone, lang)}</span>
              </a>
            </li>
          ))}
        </ul>
      </div>

      {ask ? (
        <div className="space-y-3 rounded-2xl border border-coral/30 bg-peach p-4" role="group" aria-label={tx(endUi.save, lang)}>
          <p className="text-[14px] leading-relaxed text-teal-dark">{tx(endUi.saveWarn, lang)}</p>
          <label className="flex min-h-11 items-start gap-2 text-[13.5px] text-ink">
            <input type="checkbox" checked={discreet} onChange={(e) => setDiscreet(e.target.checked)} className="mt-1 size-4.5 accent-[#176F65]" />
            {tx(endUi.discreet, lang)}
          </label>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={download} className="inline-flex min-h-12 items-center gap-1.5 rounded-full bg-teal px-5 text-[14px] font-bold text-white">
              <Download className="size-4.5" aria-hidden="true" />
              {tx(endUi.saveConfirm, lang)}
            </button>
            <button type="button" onClick={() => setAsk(false)} className="min-h-12 rounded-full border border-line bg-white px-4 text-[14px] font-semibold text-teal">
              {tx(ui.cancel, lang)}
            </button>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap gap-2">
          <button type="button" disabled={!steps.length} onClick={() => setAsk(true)} className="inline-flex min-h-12 items-center gap-1.5 rounded-full bg-teal px-5 text-[14px] font-bold text-white disabled:opacity-40">
            <Download className="size-4.5" aria-hidden="true" />
            {tx(endUi.save, lang)}
          </button>
          <button type="button" onClick={onClear} className="inline-flex min-h-12 items-center gap-1.5 rounded-full border border-line bg-white px-4 text-[14px] font-semibold text-teal hover:bg-sage">
            <Trash2 className="size-4.5" aria-hidden="true" />
            {tx(ui.clear, lang)}
          </button>
          <button type="button" onClick={quickExit} className="inline-flex min-h-12 items-center gap-1.5 rounded-full border border-danger/30 bg-peach px-4 text-[14px] font-semibold text-danger">
            <LogOut className="size-4.5" aria-hidden="true" />
            {lang === "bn" ? "দ্রুত বের হন" : "Quick exit"}
          </button>
        </div>
      )}
      {saved && (
        <p className="text-[13px] font-semibold text-teal" role="status">
          {tx(endUi.saved, lang)}
        </p>
      )}
      <button type="button" onClick={onBack} className="min-h-11 text-[13.5px] font-semibold text-teal underline-offset-2 hover:underline">
        {tx(endUi.back, lang)}
      </button>
    </div>
  );
}
