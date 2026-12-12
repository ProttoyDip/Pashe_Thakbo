"use client";

import { Check, CheckCircle2, ClipboardList, Link2, Printer, ShieldAlert, Users, Wrench, X } from "lucide-react";
import { motion } from "motion/react";
import Link from "next/link";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { ReviewNotice, SourceChips, StatusBadge } from "@/components/legal/shared";
import { isPublishable, shownStatus } from "@/lib/legal/types";
import { routes } from "@/lib/routes";
import { lockScroll } from "@/lib/smoothScroll";
import type { Resource } from "@/lib/resources/types";
import { ui } from "@/lib/resources/ui";
import { ActionLink } from "./Overview";
import { printArea, tx, useLang } from "./shared";

const toolLabel: Partial<Record<keyof typeof routes, { bn: string; en: string }>> = {
  evidence: { bn: "প্রমাণ সংরক্ষণ কিট", en: "Evidence kit" },
  takedown: { bn: "কনটেন্ট সরানোর গাইড", en: "Takedown guide" },
  legal: { bn: "আইন ও অধিকার", en: "Law & rights" },
  family: { bn: "পরিবারের জন্য", en: "For families" },
  help: { bn: "সাহায্য শুরু করুন", en: "Start getting help" },
};

/** Resource details: side drawer (desktop) / full-screen sheet (mobile). Facts only when publishable. */
export default function DetailDrawer({ r, all, autoPrint, onClose, onOpen }: { r: Resource; all: Resource[]; autoPrint?: boolean; onClose: () => void; onOpen: (id: string) => void }) {
  const lang = useLang();
  const panel = useRef<HTMLDivElement>(null);
  const [done, setDone] = useState<boolean[]>([]);
  const [copied, setCopied] = useState(false);
  const ok = isPublishable(r);
  const steps = ok ? (r.steps ?? []) : [];
  const ticked = steps.filter((_, i) => done[i]).length;

  useEffect(() => {
    lockScroll(true);
    const prev = document.activeElement as HTMLElement | null;
    panel.current?.focus();
    return () => {
      lockScroll(false);
      prev?.focus?.();
    };
  }, []);

  useEffect(() => {
    if (!autoPrint || !ok) return;
    const id = setTimeout(() => printArea(panel.current?.querySelector("[data-print-body]") as HTMLElement), 450);
    return () => clearTimeout(id);
  }, [autoPrint, ok]);

  const onKey = (e: KeyboardEvent) => {
    if (e.key === "Escape") {
      e.preventDefault(); // close only — never triggers quick exit
      onClose();
      return;
    }
    if (e.key === "Tab" && panel.current) {
      const f = panel.current.querySelectorAll<HTMLElement>("a[href],button:not([disabled]),input");
      if (!f.length) return;
      const first = f[0];
      const last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  };

  const copy = async () => {
    // only the page + resource anchor — never the private search text
    const link = `${window.location.origin}${window.location.pathname}#res-${r.id}`;
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* clipboard blocked — nothing to do */
    }
  };

  const block = (title: string, Icon: typeof Users, items?: { bn: string; en: string }[] | null, text?: string) =>
    (items?.length || text) && (
      <div className="rounded-2xl border border-line bg-white p-4">
        <h4 className="flex items-center gap-2 text-[14px] font-bold text-heading">
          <Icon className="size-4.5 text-teal" aria-hidden="true" />
          {title}
        </h4>
        {text && <p className="mt-1.5 text-[14.5px] leading-relaxed text-ink">{text}</p>}
        {items && (
          <ul className="mt-1.5 space-y-1.5">
            {items.map((it) => (
              <li key={it.en} className="flex gap-2 text-[14.5px] leading-relaxed text-ink">
                <span className="mt-2 size-1.5 shrink-0 rounded-full bg-coral" aria-hidden="true" />
                {tx(it, lang)}
              </li>
            ))}
          </ul>
        )}
      </div>
    );

  const related = (r.related ?? []).map((id) => all.find((x) => x.id === id)).filter((x): x is Resource => !!x && isPublishable(x));

  return (
    <div className="fixed inset-0 z-60" onKeyDown={onKey} data-lenis-prevent>
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 bg-teal-dark/40 backdrop-blur-sm" onClick={onClose} aria-hidden="true" />
      <motion.div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby="drawer-title"
        tabIndex={-1}
        initial={{ x: "100%" }}
        animate={{ x: 0 }}
        exit={{ x: "100%" }}
        transition={{ type: "spring", stiffness: 260, damping: 30 }}
        className="absolute inset-0 flex flex-col overflow-y-auto overscroll-contain bg-cream shadow-lift outline-none sm:inset-y-0 sm:left-auto sm:right-0 sm:w-full sm:max-w-lg"
      >
        <div className="sticky top-0 z-10 flex items-center justify-between gap-2 border-b border-line bg-cream/95 px-5 py-3 backdrop-blur">
          <StatusBadge status={shownStatus(r)} />
          <div className="flex items-center gap-1">
            {ok && (
              <>
                <button type="button" onClick={() => printArea(panel.current?.querySelector("[data-print-body]") as HTMLElement)} className="inline-flex min-h-11 items-center gap-1.5 rounded-full px-3 text-[13.5px] font-semibold text-teal hover:bg-sage">
                  <Printer className="size-4" aria-hidden="true" />
                  {tx(ui.drawer.print, lang)}
                </button>
                <button type="button" onClick={copy} className="inline-flex min-h-11 items-center gap-1.5 rounded-full px-3 text-[13.5px] font-semibold text-teal hover:bg-sage">
                  {copied ? <Check className="size-4" aria-hidden="true" /> : <Link2 className="size-4" aria-hidden="true" />}
                  <span aria-live="polite">{copied ? tx(ui.drawer.copied, lang) : tx(ui.drawer.copy, lang)}</span>
                </button>
              </>
            )}
            <button type="button" onClick={onClose} className="grid size-11 place-items-center rounded-full hover:bg-sage" aria-label={tx(ui.drawer.close, lang)}>
              <X className="size-5" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div data-print-body className="flex-1 space-y-3 p-5">
          <div>
            <h3 id="drawer-title" className="text-[22px] font-bold leading-snug text-heading">{tx(r.title, lang)}</h3>
            <p className="text-[13.5px] text-muted">{lang === "bn" ? r.title.en : r.title.bn}</p>
          </div>
          {!ok ? (
            <ReviewNotice>{tx(ui.drawer.pending, lang)}</ReviewNotice>
          ) : (
            <>
              {block(tx(ui.drawer.overview, lang), ClipboardList, null, tx(r.summary, lang))}
              {block(tx(ui.drawer.forWhom, lang), Users, null, tx(r.forWhom, lang))}
              {steps.length > 0 && (
                <div className="rounded-2xl border border-line bg-white p-4">
                  <h4 className="flex items-center gap-2 text-[14px] font-bold text-heading">
                    <CheckCircle2 className="size-4.5 text-teal" aria-hidden="true" />
                    {tx(ui.drawer.steps, lang)}
                  </h4>
                  {r.kind === "guide" && (
                    <div className="mt-2">
                      <div className="h-2 overflow-hidden rounded-full bg-sage" role="progressbar" aria-valuemin={0} aria-valuemax={steps.length} aria-valuenow={ticked} aria-label={tx(ui.drawer.progress, lang)}>
                        <motion.div className="h-full rounded-full bg-teal" animate={{ width: `${(ticked / steps.length) * 100}%` }} transition={{ duration: 0.3 }} />
                      </div>
                      <p className="mt-1 text-[12px] text-muted">{tx(ui.drawer.progress, lang)}</p>
                    </div>
                  )}
                  <ol className="mt-2 space-y-2">
                    {steps.map((s, i) => (
                      <li key={s.en}>
                        <label className="flex cursor-pointer items-start gap-3 rounded-xl px-2 py-1.5 hover:bg-sage/60">
                          <input type="checkbox" checked={!!done[i]} onChange={() => setDone((d) => { const n = [...d]; n[i] = !n[i]; return n; })} className="mt-1 size-4.5 shrink-0 accent-teal" />
                          <span className={`text-[14.5px] leading-relaxed ${done[i] ? "text-muted line-through" : "text-ink"}`}>
                            <b className="mr-1 text-teal">{(i + 1).toLocaleString(lang === "bn" ? "bn-BD" : "en")}.</b>
                            {tx(s, lang)}
                          </span>
                        </label>
                      </li>
                    ))}
                  </ol>
                </div>
              )}
              {block(tx(ui.drawer.prepare, lang), ClipboardList, r.prepare)}
              {block(tx(ui.drawer.safety, lang), ShieldAlert, r.safety)}
              <div className="rounded-2xl border border-line bg-white px-4 pb-3 pt-1">
                <SourceChips item={r} />
              </div>
              <div className="print:hidden">
                <ActionLink r={r} />
              </div>
              {related.length > 0 && (
                <div className="print:hidden">
                  <h4 className="mt-2 text-[14px] font-bold text-heading">{tx(ui.drawer.related, lang)}</h4>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {related.map((x) => (
                      <button key={x.id} type="button" onClick={() => onOpen(x.id)} className="min-h-10 rounded-full bg-sage px-3.5 text-[13.5px] font-semibold text-teal hover:bg-mint">
                        {tx(x.title, lang)}
                      </button>
                    ))}
                  </div>
                </div>
              )}
              {r.tools?.length ? (
                <div className="print:hidden">
                  <h4 className="mt-2 flex items-center gap-2 text-[14px] font-bold text-heading">
                    <Wrench className="size-4 text-teal" aria-hidden="true" />
                    {tx(ui.drawer.tools, lang)}
                  </h4>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {r.tools.map((k) => (
                      <Link key={k} href={routes[k]} className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-teal/40 bg-white px-3.5 text-[13.5px] font-semibold text-teal hover:bg-sage">
                        {toolLabel[k] ? tx(toolLabel[k], lang) : k}
                      </Link>
                    ))}
                  </div>
                </div>
              ) : null}
            </>
          )}
        </div>
      </motion.div>
    </div>
  );
}
