"use client";

import { Check, Copy, FilePenLine, Pencil, ShieldCheck, Trash2 } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useTranslations } from "next-intl";
import { useId, useState } from "react";
import { SectionHeading } from "./shared";

type Draft = { summary: string; platform: string; from: string; to: string; evidence: string; safety: string; service: string };
const empty: Draft = { summary: "", platform: "", from: "", to: "", evidence: "", safety: "", service: "" };

/**
 * Local-only complaint draft. Nothing is submitted, stored, or sent to any AI; "copy" only
 * writes to the visitor's own clipboard. Clearly labelled as NOT an official complaint.
 */
export function ComplaintDraft() {
  const t = useTranslations("legalPage");
  const uid = useId();
  const [d, setD] = useState<Draft>(empty);
  const [review, setReview] = useState(false);
  const [copied, setCopied] = useState(false);
  const platforms = t.raw("draft.platforms") as string[];
  const safetyOpts = t.raw("draft.safetyOpts") as string[];
  const serviceOpts = t.raw("draft.serviceOpts") as string[];
  const set = (k: keyof Draft) => (e: { target: { value: string } }) => setD((x) => ({ ...x, [k]: e.target.value }));
  const or = (v: string) => v.trim() || t("draft.empty");

  const text = [
    t("draft.label"),
    "",
    `${t("draft.summary")}: ${or(d.summary)}`,
    `${t("draft.platform")}: ${or(d.platform)}`,
    `${t("draft.from")}: ${or(d.from)}  ·  ${t("draft.to")}: ${or(d.to)}`,
    `${t("draft.evidence")}: ${or(d.evidence)}`,
    `${t("draft.safety")}: ${or(d.safety)}`,
    `${t("draft.service")}: ${or(d.service)}`,
  ].join("\n");

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard blocked — the visitor can still select the text */
    }
  };

  const field = "mt-1 w-full rounded-t-lg border-0 border-b-2 border-teal/25 bg-cream/60 px-3 py-2 text-[15px] text-ink outline-none transition focus:border-teal focus:bg-white";
  const lab = "block text-[13.5px] font-semibold text-heading";

  return (
    <section aria-labelledby="draft-title" className="h-full">
      <div className="relative flex h-full flex-col rounded-3xl border border-line bg-white bg-[repeating-linear-gradient(180deg,transparent_0,transparent_31px,#e8f1ec_31px,#e8f1ec_32px)] p-5 pt-10 shadow-soft sm:p-7 sm:pt-11">
        {/* spiral binding */}
        <div aria-hidden="true" className="absolute inset-x-6 -top-3 flex justify-between">
          {Array.from({ length: 12 }).map((_, i) => (
            <span key={i} className="h-6 w-2.5 rounded-full border-2 border-teal-dark bg-cream" />
          ))}
        </div>
        <span aria-hidden="true" className="absolute inset-y-0 left-12 hidden w-px bg-coral/40 sm:block" />
        <SectionHeading id="draft-title" title={t("draft.title")} />
        <p className="mt-4 inline-flex w-fit items-center gap-2 rounded-full border border-coral/30 bg-peach px-3.5 py-1.5 text-[13px] font-bold text-teal-dark">
          <FilePenLine className="size-4" aria-hidden="true" />
          {t("draft.label")}
        </p>

        <AnimatePresence mode="wait" initial={false}>
          {!review ? (
            <motion.div key="form" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.15 }} className="mt-4 grid gap-3 sm:grid-cols-2">
              <label className={`${lab} sm:col-span-2`} htmlFor={`${uid}-s`}>
                {t("draft.summary")}
                <textarea id={`${uid}-s`} rows={2} maxLength={1500} value={d.summary} onChange={set("summary")} placeholder={t("draft.summaryHint")} className={field} />
              </label>
              <label className={lab} htmlFor={`${uid}-p`}>
                {t("draft.platform")}
                <select id={`${uid}-p`} value={d.platform} onChange={set("platform")} className={field}>
                  <option value="">{t("draft.choose")}</option>
                  {platforms.map((p) => <option key={p} value={p}>{p}</option>)}
                </select>
              </label>
              <label className={lab} htmlFor={`${uid}-sv`}>
                {t("draft.service")}
                <select id={`${uid}-sv`} value={d.service} onChange={set("service")} className={field}>
                  <option value="">{t("draft.choose")}</option>
                  {serviceOpts.map((p) => <option key={p} value={p}>{p}</option>)}
                </select>
              </label>
              <label className={lab} htmlFor={`${uid}-f`}>
                {t("draft.from")}
                <input id={`${uid}-f`} type="date" value={d.from} onChange={set("from")} className={field} />
              </label>
              <label className={lab} htmlFor={`${uid}-t`}>
                {t("draft.to")}
                <input id={`${uid}-t`} type="date" value={d.to} onChange={set("to")} className={field} />
              </label>
              <label className={`${lab} sm:col-span-2`} htmlFor={`${uid}-e`}>
                {t("draft.evidence")}
                <textarea id={`${uid}-e`} rows={2} maxLength={800} value={d.evidence} onChange={set("evidence")} className={field} />
              </label>
              <fieldset className="sm:col-span-2">
                <legend className={lab}>{t("draft.safety")}</legend>
                <div className="mt-1.5 flex flex-wrap gap-2">
                  {safetyOpts.map((o) => (
                    <label key={o} className={`cursor-pointer rounded-full border px-3.5 py-1.5 text-[14px] font-semibold ${d.safety === o ? "border-teal bg-teal text-white" : "border-line bg-white text-teal"}`}>
                      <input type="radio" name={`${uid}-safety`} value={o} checked={d.safety === o} onChange={set("safety")} className="sr-only" />
                      {o}
                    </label>
                  ))}
                </div>
                {d.safety === safetyOpts[1] && <p className="mt-2 text-[13.5px] font-semibold text-danger">{t("draft.safetyYes")}</p>}
              </fieldset>
            </motion.div>
          ) : (
            <motion.pre key="review" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.15 }} className="mt-4 whitespace-pre-wrap rounded-2xl border border-line bg-sage/60 p-4 font-sans text-[14.5px] leading-relaxed text-ink">
              {text}
            </motion.pre>
          )}
        </AnimatePresence>

        <p className="mt-4 flex items-start gap-2 text-[13px] text-muted">
          <ShieldCheck className="mt-0.5 size-4 shrink-0 text-teal" aria-hidden="true" />
          {t("draft.privacy")}
        </p>
        <p className="mt-1 text-[13px] font-semibold text-teal-dark">{t("draft.notFiled")}</p>

        <div className="mt-auto flex flex-wrap gap-2 pt-5">
          <button type="button" onClick={() => setReview((r) => !r)} className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-teal px-4 text-[14px] font-semibold text-white hover:bg-teal-600">
            <Pencil className="size-4" aria-hidden="true" />
            {review ? t("draft.edit") : t("draft.review")}
          </button>
          <button type="button" onClick={copy} className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-teal/40 bg-white px-4 text-[14px] font-semibold text-teal hover:bg-sage">
            {copied ? <Check className="size-4" aria-hidden="true" /> : <Copy className="size-4" aria-hidden="true" />}
            <span aria-live="polite">{copied ? t("draft.copied") : t("draft.copy")}</span>
          </button>
          <button type="button" onClick={() => { setD(empty); setReview(false); }} className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-line px-4 text-[14px] font-semibold text-teal hover:bg-sage">
            <Trash2 className="size-4" aria-hidden="true" />
            {t("draft.clear")}
          </button>
        </div>
      </div>
    </section>
  );
}
