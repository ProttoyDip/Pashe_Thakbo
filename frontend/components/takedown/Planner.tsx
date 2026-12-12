"use client";

import { ArrowRight, Check, Download, FileSearch, Globe, RotateCcw, Search, Share2, ShieldAlert, Wand2, LifeBuoy } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { SourceChips } from "@/components/legal/shared";
import { ActionLink } from "@/components/resources/Overview";
import { tx, useLang, type Lang } from "@/components/resources/shared";
import { useReducedMotionSafe } from "@/hooks/useReducedMotionSafe";
import { ageLabels, placeLabels, planner, stepText, typeLabels } from "@/lib/takedown/content";
import { ageGroups, buildTakedownPlan, extraPlaces, harmTypes, treatAsMinor, type AgeGroup, type HarmType, type PlanStep } from "@/lib/takedown/rules";
import { exportNames } from "@/lib/takedown/tracker";
import { routes } from "@/lib/routes";
import { smoothScrollTo } from "@/lib/smoothScroll";
import { copyText, downloadText, platformReady, Title, useTakedownData } from "./shared";
import { digits } from "@/lib/i18n/digits";

const chip =
  "flex min-h-10 cursor-pointer items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-[12.5px] sm:px-3 sm:text-[13.5px] font-semibold leading-snug transition has-[:checked]:border-teal has-[:checked]:bg-teal has-[:checked]:text-white has-[:focus-visible]:outline has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-teal border-line bg-white text-teal-dark hover:border-teal/50 hover:bg-mint";

/** Progress ring for the plan (no animation loops — it only moves when a step is ticked). */
function Ring({ done, total, lang }: { done: number; total: number; lang: string }) {
  const r = 22;
  const c = 2 * Math.PI * r;
  const pct = total ? done / total : 0;
  return (
    <div className="relative grid size-12 shrink-0 place-items-center rounded-full bg-white sm:size-14" role="img" aria-label={`${digits(done, lang)}/${digits(total, lang)}`}>
      <svg viewBox="0 0 56 56" className="absolute inset-0 -rotate-90" aria-hidden="true">
        <circle cx="28" cy="28" r={r} fill="none" stroke="var(--color-line)" strokeWidth="6" />
        <circle cx="28" cy="28" r={r} fill="none" stroke="var(--color-teal)" strokeWidth="6" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - pct)} className="transition-[stroke-dashoffset] duration-500" />
      </svg>
      <span className="text-[13px] font-bold text-heading">
        {digits(done, lang)}/{digits(total, lang)}
      </span>
    </div>
  );
}

function useStepInfo() {
  const lang = useLang();
  const { byId, platformById } = useTakedownData();
  return (s: PlanStep): { title: string; lines: string[] } | null => {
    switch (s.kind) {
      case "evidence":
        return { title: tx(stepText.evidence.title, lang), lines: [tx(stepText.evidence[s.variant], lang)] };
      case "manipulated":
        return { title: tx(stepText.manipulated.title, lang), lines: [tx(stepText.manipulated.body, lang)] };
      case "pending":
        return { title: tx(stepText.pending[s.id], lang), lines: [tx(s.id === "google" ? stepText.pending.googleBody : stepText.pending.body, lang)] };
      case "notRemoved":
        return { title: tx(stepText.notRemoved.title, lang), lines: [tx(stepText.notRemoved.body, lang)] };
      case "resource": {
        const r = byId(s.id);
        if (!r) return null;
        return { title: tx(r.title, lang), lines: [tx(r.summary, lang), ...(r.steps ?? []).map((x) => tx(x, lang))] };
      }
      case "platform": {
        const p = platformById(s.id);
        if (!p) return null;
        return { title: tx(p.name, lang), lines: platformReady(p) ? p.steps.map((x) => tx(x, lang)) : [tx(stepText.platformPending, lang)] };
      }
    }
  };
}

function StepBody({ s, lang }: { s: PlanStep; lang: Lang }) {
  const { byId, platformById } = useTakedownData();
  const go = (id: string) => smoothScrollTo(`#${id}`);
  const linkCls = "mt-2 inline-flex min-h-11 items-center gap-1.5 rounded-full bg-mint px-4 text-[13.5px] font-bold text-teal transition hover:bg-teal hover:text-white";
  switch (s.kind) {
    case "evidence":
      return (
        <>
          <p className={`text-[14px] leading-relaxed ${s.variant === "linksOnly" ? "font-semibold text-teal-dark" : "text-ink/85"}`}>{tx(stepText.evidence[s.variant], lang)}</p>
          <Link href={routes.evidence} className={linkCls}>
            {tx(stepText.evidence.cta, lang)}
            <ArrowRight className="size-3.5" aria-hidden="true" />
          </Link>
        </>
      );
    case "manipulated":
      return (
        <>
          <p className="text-[14px] leading-relaxed text-ink/85">{tx(stepText.manipulated.body, lang)}</p>
          <a href="#harm-title" onClick={(e) => { e.preventDefault(); go("harm-title"); }} className={linkCls}>
            {tx(stepText.manipulated.cta, lang)}
            <ArrowRight className="size-3.5" aria-hidden="true" />
          </a>
        </>
      );
    case "pending":
      return <p className="text-[14px] leading-relaxed text-ink/85">{tx(s.id === "google" ? stepText.pending.googleBody : stepText.pending.body, lang)}</p>;
    case "notRemoved":
      return (
        <>
          <p className="text-[14px] leading-relaxed text-ink/85">{tx(stepText.notRemoved.body, lang)}</p>
          <a href="#not-removed" onClick={(e) => { e.preventDefault(); go("not-removed"); }} className={linkCls}>
            {tx(stepText.notRemoved.cta, lang)}
            <ArrowRight className="size-3.5" aria-hidden="true" />
          </a>
        </>
      );
    case "resource": {
      const r = byId(s.id);
      if (!r) return null;
      return (
        <>
          <p className="text-[14px] leading-relaxed text-ink/85">{tx(r.summary, lang)}</p>
          {!!r.steps?.length && (
            <ol className="mt-2 space-y-1 text-[13.5px] leading-snug text-ink/85">
              {r.steps.map((x, i) => (
                <li key={i} className="flex gap-2">
                  <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-sage text-[11px] font-bold text-teal">{(i + 1).toLocaleString(lang === "bn" ? "bn-BD" : "en")}</span>
                  {tx(x, lang)}
                </li>
              ))}
            </ol>
          )}
          {r.safety?.map((x, i) => (
            <p key={i} className="mt-2 rounded-xl bg-sun/35 px-3 py-1.5 text-[13px] font-semibold text-teal-dark">{tx(x, lang)}</p>
          ))}
          <div className="mt-2 [&_a]:min-h-11 [&_a]:text-[13.5px]">
            <ActionLink r={r} />
          </div>
          <SourceChips item={r} compact />
        </>
      );
    }
    case "platform": {
      const p = platformById(s.id);
      if (!p) return null;
      if (!platformReady(p)) return null;
      return (
        <>
          <ol className="space-y-1 text-[13.5px] leading-snug text-ink/85">
            {p.steps.map((x, i) => (
              <li key={i} className="flex gap-2">
                <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-sage text-[11px] font-bold text-teal">{(i + 1).toLocaleString(lang === "bn" ? "bn-BD" : "en")}</span>
                {tx(x, lang)}
              </li>
            ))}
          </ol>
          <SourceChips item={p} compact />
        </>
      );
    }
  }
}

const stepIcon = (s: PlanStep) =>
  s.kind === "evidence" ? FileSearch : s.kind === "manipulated" ? Wand2 : s.kind === "pending" ? (s.id === "google" ? Search : Globe) : s.kind === "notRemoved" ? LifeBuoy : s.kind === "platform" ? Globe : ShieldAlert;

/** Wizard (three questions) + the live, numbered plan. Answers live in memory only. */
export function Planner() {
  const lang = useLang();
  const reduce = useReducedMotionSafe();
  const { platforms, byId, platformById } = useTakedownData();
  const info = useStepInfo();
  const [type, setType] = useState<HarmType | null>(null);
  const [places, setPlaces] = useState<string[]>([]);
  const [age, setAge] = useState<AgeGroup | null>(null);
  const [done, setDone] = useState<Set<string>>(() => new Set());
  const [copied, setCopied] = useState(false);

  const plan = useMemo(
    () =>
      buildTakedownPlan({ type, platforms: places, age }).filter((s) =>
        s.kind === "resource" ? !!byId(s.id) : s.kind === "platform" ? platformReady(platformById(s.id)) : true,
      ),
    [type, places, age, byId, platformById],
  );
  const doneCount = plan.filter((s) => done.has(s.key)).length;

  const toggle = (k: string) =>
    setDone((d) => {
      const n = new Set(d);
      if (n.has(k)) n.delete(k);
      else n.add(k);
      return n;
    });
  const togglePlace = (id: string) => setPlaces((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));
  const reset = () => {
    setType(null);
    setPlaces([]);
    setAge(null);
    setDone(new Set());
  };

  const planText = () =>
    [
      tx(planner.planTitle, lang),
      "",
      ...plan.flatMap((s, i) => {
        const inf = info(s);
        if (!inf) return [];
        return [`${done.has(s.key) ? "[x]" : "[ ]"} ${i + 1}. ${inf.title}`, ...inf.lines.map((l) => `    – ${l}`), ""];
      }),
    ].join("\n");

  const share = async () => {
    const text = planText();
    if (typeof navigator.share === "function") {
      try {
        await navigator.share({ text });
        return;
      } catch {
        /* cancelled — fall back to copy */
      }
    }
    if (await copyText(text)) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    }
  };

  const showMinor = type !== null && age !== null && treatAsMinor(age);

  return (
    <section aria-labelledby="plan-title" className="mx-auto max-w-6xl scroll-mt-28 px-4 py-6 sm:py-8 sm:px-6">
      <Title id="plan-title" eyebrow={tx(planner.eyebrow, lang)} title={tx(planner.title, lang)} sub={tx(planner.sub, lang)} />

      <div className="mt-4 space-y-4">
        {/* questions */}
        <form className="grid items-stretch gap-2.5 sm:gap-3 lg:grid-cols-[1.1fr_1.35fr_0.85fr]" onSubmit={(e) => e.preventDefault()}>
          <fieldset className="rounded-3xl border border-teal/15 bg-linear-to-br from-mint/90 via-white to-white p-3 sm:p-4 shadow-soft transition hover:shadow-lift">
            <legend className="float-left mb-2.5 w-full text-[13.5px] sm:mb-3 sm:text-[14.5px] font-bold leading-snug text-heading">
              <span className="mr-2 inline-grid size-7 place-items-center rounded-xl bg-teal text-[12.5px] text-white shadow-soft">{lang === "bn" ? "১" : "1"}</span>
              {tx(planner.qType, lang)}
            </legend>
            <div role="radiogroup" aria-label={tx(planner.qType, lang)} className="clear-both grid grid-cols-2 gap-1.5 sm:gap-2">
              {harmTypes.map((t) => (
                <label key={t} className={chip}>
                  <input type="radio" name="td-type" value={t} checked={type === t} onChange={() => setType(t)} className="sr-only" />
                  {tx(typeLabels[t], lang)}
                </label>
              ))}
            </div>
          </fieldset>

          <fieldset className="rounded-3xl border border-coral/20 bg-linear-to-br from-peach via-white to-white p-3 sm:p-4 shadow-soft transition hover:shadow-lift">
            <legend className="float-left mb-2.5 w-full text-[13.5px] sm:mb-3 sm:text-[14.5px] font-bold leading-snug text-heading">
              <span className="mr-2 inline-grid size-7 place-items-center rounded-xl bg-coral text-[12.5px] text-white shadow-soft">{lang === "bn" ? "২" : "2"}</span>
              {tx(planner.qPlaces, lang)}
            </legend>
            <div className="clear-both flex flex-wrap gap-1.5 sm:gap-2">
              {platforms.map((p) => (
                <label key={p.id} className={chip}>
                  <input type="checkbox" name="td-place" value={p.id} checked={places.includes(p.id)} onChange={() => togglePlace(p.id)} className="sr-only" />
                  {places.includes(p.id) && <Check className="size-3.5" aria-hidden="true" />}
                  {tx(p.name, lang)}
                </label>
              ))}
              {extraPlaces.map((id) => (
                <label key={id} className={chip}>
                  <input type="checkbox" name="td-place" value={id} checked={places.includes(id)} onChange={() => togglePlace(id)} className="sr-only" />
                  {places.includes(id) && <Check className="size-3.5" aria-hidden="true" />}
                  {tx(placeLabels[id], lang)}
                </label>
              ))}
            </div>
          </fieldset>

          <fieldset className="rounded-3xl border border-sun bg-linear-to-br from-sun/50 via-white to-white p-3 sm:p-4 shadow-soft transition hover:shadow-lift">
            <legend className="float-left mb-2.5 w-full text-[13.5px] sm:mb-3 sm:text-[14.5px] font-bold leading-snug text-heading">
              <span className="mr-2 inline-grid size-7 place-items-center rounded-xl bg-teal-dark text-[12.5px] text-white shadow-soft">{lang === "bn" ? "৩" : "3"}</span>
              {tx(planner.qAge, lang)}
            </legend>
            <div role="radiogroup" aria-label={tx(planner.qAge, lang)} className="clear-both grid grid-cols-3 gap-1.5 sm:gap-2 lg:grid-cols-1">
              {ageGroups.map((a) => (
                <label key={a} className={`${chip} justify-center text-center`}>
                  <input type="radio" name="td-age" value={a} checked={age === a} onChange={() => setAge(a)} className="sr-only" />
                  {tx(ageLabels[a], lang)}
                </label>
              ))}
            </div>
          </fieldset>

          {showMinor && (
            <p data-still="true" className="rounded-2xl border border-coral/40 bg-peach lg:col-span-3 px-4 py-3 text-[14px] font-semibold leading-relaxed text-teal-dark">
              {tx(planner.minorNote, lang)}
            </p>
          )}

          {(type || places.length > 0 || age) && (
            <button type="button" onClick={reset} className="inline-flex min-h-10 w-fit items-center gap-1.5 rounded-full px-3 text-[13.5px] font-semibold text-teal hover:bg-sage lg:col-span-3">
              <RotateCcw className="size-4" aria-hidden="true" />
              {tx(planner.reset, lang)}
            </button>
          )}
        </form>

        {/* live plan */}
        <div className="relative overflow-hidden rounded-3xl border border-teal/15 bg-linear-to-br from-teal-dark via-teal to-teal-600 p-3 shadow-lift sm:p-5" aria-live="polite">
          <div className="flex items-center gap-4">
            <Ring done={doneCount} total={plan.length} lang={lang} />
            <div className="min-w-0 flex-1">
              <h3 className="text-[17px] font-bold text-white sm:text-[19px]">{tx(planner.planTitle, lang)}</h3>
              <p className="text-[13px] text-white/80">
                {plan.length ? `${doneCount.toLocaleString(lang === "bn" ? "bn-BD" : "en")}/${plan.length.toLocaleString(lang === "bn" ? "bn-BD" : "en")} ${tx(planner.done, lang)}` : tx(planner.empty, lang)}
              </p>
            </div>
          </div>

          {plan.length > 0 && (
            <>
              <ol className="mt-3 grid gap-2 sm:mt-4 sm:gap-2.5 md:auto-rows-fr md:grid-cols-2 xl:grid-cols-3">
                <AnimatePresence initial={false}>
                  {plan.map((s, i) => {
                    const inf = info(s);
                    if (!inf) return null;
                    const Icon = stepIcon(s);
                    const isDone = done.has(s.key);
                    return (
                      <motion.li
                        key={s.key}
                        layout={!reduce}
                        initial={reduce ? false : { opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={reduce ? { opacity: 0 } : { opacity: 0, y: -6 }}
                        transition={{ duration: 0.25 }}
                        className={`flex h-full flex-col rounded-2xl border border-white/60 bg-white p-3 shadow-soft ${isDone ? "opacity-75" : ""}`}
                      >
                        <div className="flex items-start gap-3">
                          <label className="mt-0.5 grid size-7 shrink-0 cursor-pointer place-items-center rounded-lg border-2 border-teal/50 has-[:checked]:border-teal has-[:checked]:bg-teal has-[:focus-visible]:outline has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-teal">
                            <input type="checkbox" className="sr-only" checked={isDone} onChange={() => toggle(s.key)} aria-label={`${i + 1}. ${inf.title}`} />
                            {isDone && <Check className="size-4 text-white" aria-hidden="true" />}
                          </label>
                          <div className="min-w-0 flex-1">
                            <p className={`flex items-center gap-2 text-[14.5px] font-bold leading-snug text-heading ${isDone ? "line-through decoration-teal/50" : ""}`}>
                              <span className="text-teal">{(i + 1).toLocaleString(lang === "bn" ? "bn-BD" : "en")}.</span>
                              <Icon className="size-4 shrink-0 text-coral" aria-hidden="true" />
                              {inf.title}
                            </p>
                            <div className="mt-1.5">
                              <StepBody s={s} lang={lang} />
                            </div>
                          </div>
                        </div>
                      </motion.li>
                    );
                  })}
                </AnimatePresence>
              </ol>
              <div className="mt-4 flex flex-wrap gap-2">
                <button type="button" onClick={() => downloadText(exportNames.plan, planText())} className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-white px-4 text-[13.5px] font-bold text-teal hover:bg-mint">
                  <Download className="size-4" aria-hidden="true" />
                  {tx(planner.save, lang)}
                </button>
                <button type="button" onClick={share} className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-white/50 px-4 text-[13.5px] font-bold text-white hover:bg-white/10">
                  {copied ? <Check className="size-4" aria-hidden="true" /> : <Share2 className="size-4" aria-hidden="true" />}
                  {copied ? tx(planner.copied, lang) : tx(planner.share, lang)}
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
