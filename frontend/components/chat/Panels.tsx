"use client";

import { ArrowDown, ArrowUp, Check, ChevronDown, CircleHelp, Gavel, Layers, MessageCircle, RotateCcw, SkipForward, Wrench } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { SourceChips, StatusBadge } from "@/components/legal/shared";
import type { Law } from "@/lib/chat/laws";
import { tx, useLang } from "@/components/resources/shared";
import { answerLabel, typeMeta } from "@/lib/chat/copy";
import type { ChatState, ClassifyState, EditKey } from "@/lib/chat/machine";
import type { Need, PlanStep } from "@/lib/chat/plan";
import { abuseTypes, stages, type AbuseType, type ClassifyResult, type Stage, type StepStatus, type ToolId } from "@/lib/chat/types";
import { tools, ui } from "@/lib/chat/ui";
import type { Resource } from "@/lib/resources/types";
import { ThinkingDots } from "./BondhuFace";
import { ResourceMini, useChatData } from "./data";

const num = (n: number, lang: "bn" | "en") => n.toLocaleString(lang === "bn" ? "bn-BD" : "en");

/* ------------------------------------------------------------------ laws */

/** Act + section, what it covers, and the maximum penalty — only sourced rows reach here (lib/chat/laws.ts). */
export function LawCards({ laws }: { laws: Law[] }) {
  const lang = useLang();
  return (
    <section aria-label={tx(ui.lawsTitle, lang)} className="space-y-2">
      {laws.map((l) => (
        <article key={l.id} className="rounded-2xl border border-line bg-white p-3.5 shadow-soft">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <h2 className="flex items-center gap-1.5 text-[14.5px] font-bold text-heading">
              <Gavel className="size-4 shrink-0 text-teal" aria-hidden="true" />
              {l.name}
              {l.section && <span className="font-semibold text-teal">· {l.section}</span>}
            </h2>
            <StatusBadge status={l.status} />
          </div>
          <p className="mt-1.5 text-[13.5px] leading-relaxed text-ink">{tx(l.summary, lang)}</p>
          {l.maxPenalty && (
            <p className="mt-2 rounded-xl bg-peach/70 px-3 py-2 text-[13px] leading-relaxed text-teal-dark">
              <span className="font-bold">{tx(ui.maxPenalty, lang)}:</span> <span lang="en">{l.maxPenalty}</span>
              {lang === "bn" && <span className="block text-[11.5px] text-muted">{tx(ui.penaltyEnOnly, lang)}</span>}
            </p>
          )}
          <SourceChips item={l} compact />
        </article>
      ))}
      <p className="text-[12px] leading-relaxed text-muted">{tx(ui.lawNote, lang)}</p>
    </section>
  );
}

/* ------------------------------------------------------------------ step indicator */

/** Discreet progress through the optional questions. Answered personal questions can be changed. */
export function StepIndicator({ state, onEdit }: { state: ChatState; onEdit: (k: EditKey) => void }) {
  const lang = useLang();
  const current: Stage = state.stage === "free" ? "plan" : state.stage;
  const idx = stages.indexOf(current as (typeof stages)[number]);
  return (
    <nav aria-label={lang === "bn" ? "কথোপকথনের ধাপ" : "Conversation steps"} className="mx-auto w-full max-w-[720px] px-3 sm:px-5">
      <ol className="flex items-center gap-1">
        {stages.map((s, i) => {
          const editable = (s === "who" || s === "age" || s === "gender") && i < idx && state.ctx[s] !== undefined;
          const on = i === idx;
          const past = i < idx;
          return (
            <li key={s} className="flex flex-1 items-center">
              {(() => {
                const cls = `group relative block h-1.5 w-full rounded-full transition-all duration-500 ${on ? "bg-teal" : past ? "bg-teal/45" : "bg-line"}`;
                const tip = (
                  <span className="pointer-events-none absolute -bottom-6 left-1/2 hidden -translate-x-1/2 whitespace-nowrap rounded-full bg-heading px-2 py-0.5 text-[11px] text-white group-hover:block group-focus-visible:block">
                    {tx(ui.stageNames[s], lang)}
                  </span>
                );
                return editable ? (
                  <button type="button" onClick={() => onEdit(s as EditKey)} aria-label={`${tx(ui.stageNames[s], lang)} — ${tx(ui.change, lang)}`} className={`${cls} cursor-pointer hover:h-2.5`}>
                    {tip}
                  </button>
                ) : (
                  <span aria-current={on ? "step" : undefined} title={tx(ui.stageNames[s], lang)} className={cls}>
                    <span className="sr-only">{tx(ui.stageNames[s], lang)}</span>
                  </span>
                );
              })()}
            </li>
          );
        })}
      </ol>
      <p className="mt-1 flex justify-between text-[11.5px] text-muted">
        <span>{tx(ui.stageNames[current as Exclude<Stage, "free">], lang)}</span>
        <span>{tx(ui.optionalNote, lang)}</span>
      </p>
    </nav>
  );
}

/* ------------------------------------------------------------------ classification */

/** "Does it match any of these?" — multi-select, never a legal finding. */
export function ClassifyCard({ status, suggestions, onConfirm }: { status: ClassifyState; suggestions: ClassifyResult; onConfirm: (types: AbuseType[]) => void }) {
  const lang = useLang();
  const [picked, setPicked] = useState<AbuseType[]>(() => suggestions.filter((s) => s.score >= 0.6).map((s) => s.type));
  const [en, setEn] = useState(false);
  if (status === "loading")
    return (
      <div className="flex items-center gap-3 rounded-3xl border border-line bg-white p-4 shadow-soft" role="status">
        <ThinkingDots />
        <span className="text-[14px] text-muted">{tx(ui.classifyLoading, lang)}</span>
      </div>
    );
  const hint = new Set(suggestions.map((s) => s.type));
  const toggle = (t: AbuseType) => setPicked((p) => (p.includes(t) ? p.filter((x) => x !== t) : [...p, t]));
  return (
    <motion.fieldset initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="rounded-3xl border border-line bg-white p-4 shadow-lift sm:p-5">
      <legend className="sr-only">{tx(ui.classifyTitle, lang)}</legend>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-[17px] font-bold text-heading">{tx(ui.classifyTitle, lang)}</h2>
        {lang === "bn" && (
          <button type="button" onClick={() => setEn((v) => !v)} aria-pressed={en} className="min-h-9 rounded-full px-3 text-[12.5px] font-semibold text-teal underline-offset-2 hover:underline">
            {tx(en ? ui.hideEnglish : ui.showEnglish, lang)}
          </button>
        )}
      </div>
      <ul className="mt-3 grid gap-2 sm:grid-cols-2">
        {abuseTypes.map((t) => {
          const on = picked.includes(t);
          return (
            <li key={t}>
              <label className={`flex min-h-12 cursor-pointer items-start gap-3 rounded-2xl border p-3 transition ${on ? "border-teal bg-mint" : "border-line bg-cream-2 hover:border-teal/40"}`}>
                <input type="checkbox" checked={on} onChange={() => toggle(t)} className="mt-1 size-4.5 accent-[#176F65]" />
                <span className="min-w-0">
                  <span className="flex flex-wrap items-center gap-1.5 text-[14.5px] font-bold text-heading">
                    {tx(typeMeta[t].title, lang)}
                    {hint.has(t) && <span className="rounded-full bg-sun px-2 py-px text-[11px] font-bold text-teal-dark">{tx(ui.suggested, lang)}</span>}
                  </span>
                  <span className="block text-[13px] leading-snug text-muted">{tx(typeMeta[t].desc, lang)}</span>
                  {en && lang === "bn" && (
                    <span lang="en" className="mt-0.5 block text-[12px] text-muted/80">
                      {typeMeta[t].title.en} — {typeMeta[t].desc.en}
                    </span>
                  )}
                </span>
              </label>
            </li>
          );
        })}
      </ul>
      <p className="mt-3 flex items-start gap-1.5 text-[12.5px] text-muted">
        <CircleHelp className="mt-0.5 size-3.5 shrink-0 text-teal" aria-hidden="true" />
        {tx(ui.classifyNote, lang)}
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" disabled={!picked.length} onClick={() => onConfirm(picked)} className="inline-flex min-h-12 items-center gap-1.5 rounded-full bg-teal px-5 text-[14.5px] font-bold text-white transition hover:bg-teal-600 disabled:opacity-40">
          <Check className="size-4.5" aria-hidden="true" />
          {tx(ui.confirm, lang)}
          {picked.length > 0 && <span className="rounded-full bg-white/20 px-1.5 text-[12px]">{num(picked.length, lang)}</span>}
        </button>
        <button type="button" onClick={() => onConfirm([])} className="min-h-12 rounded-full border border-line bg-white px-4 text-[14px] font-semibold text-teal hover:bg-sage">
          {tx(ui.other, lang)}
        </button>
        <button type="button" onClick={() => onConfirm([])} className="min-h-12 rounded-full border border-line bg-white px-4 text-[14px] font-semibold text-teal hover:bg-sage">
          {tx(ui.notSure, lang)}
        </button>
      </div>
    </motion.fieldset>
  );
}

/* ------------------------------------------------------------------ plan dashboard */

function Ring({ done, total }: { done: number; total: number }) {
  const lang = useLang();
  const R = 26;
  const C = 2 * Math.PI * R;
  const p = total ? done / total : 0;
  return (
    <div className="relative grid size-16 shrink-0 place-items-center">
      <svg viewBox="0 0 64 64" className="absolute inset-0 -rotate-90" aria-hidden="true">
        <circle cx="32" cy="32" r={R} fill="none" strokeWidth="6" className="stroke-sage" />
        <motion.circle cx="32" cy="32" r={R} fill="none" strokeWidth="6" strokeLinecap="round" className="stroke-teal" strokeDasharray={C} animate={{ strokeDashoffset: C * (1 - p) }} initial={false} transition={{ duration: 0.6 }} />
      </svg>
      <span className="text-[13px] font-bold text-teal-dark">
        {num(done, lang)}/{num(total, lang)}
      </span>
    </div>
  );
}

type PlanProps = {
  steps: PlanStep[];
  status: Partial<Record<Need, StepStatus>>;
  recs: Resource[];
  ctxLine?: React.ReactNode;
  onStatus: (id: Need, s: StepStatus) => void;
  onMove: (id: Need, dir: -1 | 1) => void;
  onDiscuss: (step: PlanStep) => void;
  onTool: (t: ToolId) => void;
};

export function PlanDashboard({ steps, status, recs, ctxLine, onStatus, onMove, onDiscuss, onTool }: PlanProps) {
  const lang = useLang();
  const { byId } = useChatData();
  const [open, setOpen] = useState<Need | null>(null);
  const done = steps.filter((s) => status[s.id] === "done").length;

  if (!steps.length)
    return (
      <div className="rounded-3xl border border-dashed border-line bg-white/70 p-5 text-center">
        <Layers className="mx-auto size-8 text-teal/50" aria-hidden="true" />
        <p className="mt-2 text-[14px] text-muted">{tx(ui.planNone, lang)}</p>
      </div>
    );

  return (
    <section aria-labelledby="plan-title" className="space-y-3">
      <div className="flex items-center gap-3 rounded-3xl bg-linear-to-br from-teal to-teal-dark p-4 text-white shadow-lift">
        <div className="rounded-full bg-white p-0.5">
          <Ring done={done} total={steps.length} />
        </div>
        <div className="min-w-0">
          <h2 id="plan-title" className="text-[17px] font-bold leading-snug">{tx(ui.planTitle, lang)}</h2>
          <p className="text-[13px] text-white/80">
            {num(done, lang)}/{num(steps.length, lang)} {tx(ui.doneOf, lang)} · {tx(ui.planSub, lang)}
          </p>
        </div>
      </div>
      {ctxLine}

      <ol className="space-y-2.5">
        <AnimatePresence initial={false}>
          {steps.map((s, i) => {
            const st = status[s.id] ?? "todo";
            const r = byId(s.resId);
            const expanded = open === s.id;
            return (
              <motion.li
                key={s.id}
                layout
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.25 }}
                className={`rounded-3xl border p-3.5 transition-colors ${st === "done" ? "border-teal/30 bg-mint/70" : st === "skipped" ? "border-line bg-cream-2/80" : "border-line bg-white shadow-soft"}`}
              >
                <div className="flex items-start gap-3">
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={st === "done"}
                    onClick={() => onStatus(s.id, st === "done" ? "todo" : "done")}
                    aria-label={`${tx(s.title, lang)} — ${tx(st === "done" ? ui.undo : ui.done, lang)}`}
                    className={`grid size-10 shrink-0 place-items-center rounded-full border-2 text-[14px] font-bold transition ${st === "done" ? "border-teal bg-teal text-white" : "border-teal/40 bg-white text-teal hover:border-teal"}`}
                  >
                    {st === "done" ? <Check className="size-5" aria-hidden="true" /> : num(i + 1, lang)}
                  </button>
                  <div className="min-w-0 flex-1">
                    <h3 className={`text-[15px] font-bold leading-snug ${st === "skipped" ? "text-muted" : "text-heading"}`}>
                      {tx(s.title, lang)}
                      {st === "skipped" && <span className="ml-1.5 rounded-full bg-sage px-2 py-px text-[11px] font-semibold text-teal">{tx(ui.skipped, lang)}</span>}
                    </h3>
                    <p className="mt-0.5 text-[13.5px] leading-relaxed text-ink/80">{tx(s.body, lang)}</p>
                    <button type="button" onClick={() => setOpen(expanded ? null : s.id)} aria-expanded={expanded} className="mt-1 inline-flex min-h-9 items-center gap-1 text-[12.5px] font-semibold text-teal">
                      <ChevronDown className={`size-4 transition-transform ${expanded ? "rotate-180" : ""}`} aria-hidden="true" />
                      {tx(ui.why, lang)}
                    </button>
                    <AnimatePresence initial={false}>
                      {expanded && (
                        <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                          <p className="rounded-2xl bg-sun/40 px-3 py-2 text-[13px] text-teal-dark">{tx(s.why, lang)}</p>
                          {r && <SourceChips item={r} compact />}
                        </motion.div>
                      )}
                    </AnimatePresence>
                    {!expanded && r && <SourceChips item={r} compact />}
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {s.tool && (
                        <button type="button" onClick={() => onTool(s.tool!)} className="inline-flex min-h-10 items-center gap-1 rounded-full bg-teal px-3 text-[12.5px] font-bold text-white hover:bg-teal-600">
                          <Wrench className="size-3.5" aria-hidden="true" />
                          {tx(tools[s.tool].name, lang)}
                        </button>
                      )}
                      <button type="button" onClick={() => onDiscuss(s)} className="inline-flex min-h-10 items-center gap-1 rounded-full border border-line bg-white px-3 text-[12.5px] font-semibold text-teal hover:bg-sage">
                        <MessageCircle className="size-3.5" aria-hidden="true" />
                        {tx(ui.discuss, lang)}
                      </button>
                      {st === "skipped" ? (
                        <button type="button" onClick={() => onStatus(s.id, "todo")} className="inline-flex min-h-10 items-center gap-1 rounded-full px-2.5 text-[12.5px] font-semibold text-muted hover:text-teal">
                          <RotateCcw className="size-3.5" aria-hidden="true" />
                          {tx(ui.undo, lang)}
                        </button>
                      ) : st !== "done" ? (
                        <button type="button" onClick={() => onStatus(s.id, "skipped")} className="inline-flex min-h-10 items-center gap-1 rounded-full px-2.5 text-[12.5px] font-semibold text-muted hover:text-teal">
                          <SkipForward className="size-3.5" aria-hidden="true" />
                          {tx(ui.skip, lang)}
                        </button>
                      ) : null}
                      {/* reordering is offered for everything except the safety step, which always stays first */}
                      {s.id !== "safe" && (
                        <span className="ml-auto flex">
                          <button type="button" disabled={i === 0 || steps[i - 1]?.id === "safe"} onClick={() => onMove(s.id, -1)} className="grid size-10 place-items-center rounded-full text-muted hover:bg-sage hover:text-teal disabled:opacity-30" aria-label={`${tx(ui.up, lang)}: ${tx(s.title, lang)}`}>
                            <ArrowUp className="size-4" aria-hidden="true" />
                          </button>
                          <button type="button" disabled={i === steps.length - 1} onClick={() => onMove(s.id, 1)} className="grid size-10 place-items-center rounded-full text-muted hover:bg-sage hover:text-teal disabled:opacity-30" aria-label={`${tx(ui.down, lang)}: ${tx(s.title, lang)}`}>
                            <ArrowDown className="size-4" aria-hidden="true" />
                          </button>
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </motion.li>
            );
          })}
        </AnimatePresence>
      </ol>
      <p className="rounded-2xl bg-cream-2 px-3 py-2 text-[12.5px] leading-snug text-muted">{tx(ui.noGuarantee, lang)}</p>

      <div>
        <h3 className="mt-2 text-[15px] font-bold text-heading">{tx(ui.recsTitle, lang)}</h3>
        {recs.length ? (
          <div className="mt-2 grid gap-2">
            {recs.map((r) => (
              <ResourceMini key={r.id} r={r} />
            ))}
          </div>
        ) : (
          <p className="mt-1 text-[13px] text-muted">{tx(ui.recsEmpty, lang)}</p>
        )}
      </div>
    </section>
  );
}

/** Small summary of the visitor's optional answers, each changeable. */
export function AnswersLine({ state, onEdit }: { state: ChatState; onEdit: (k: EditKey) => void }) {
  const lang = useLang();
  const items: { k: EditKey; label: string }[] = [];
  const { who, age, gender } = state.ctx;
  if (who !== undefined) items.push({ k: "who", label: who ? tx(answerLabel.who[who], lang) : tx(ui.notSaid, lang) });
  if (age !== undefined) items.push({ k: "age", label: age ? tx(answerLabel.age[age], lang) : tx(ui.notSaid, lang) });
  if (gender !== undefined && who !== "other") items.push({ k: "gender", label: gender ? tx(answerLabel.gender[gender], lang) : tx(ui.notSaid, lang) });
  if (!items.length) return null;
  return (
    <div className="flex flex-wrap items-center gap-1.5 text-[12.5px]">
      <span className="font-semibold text-muted">{tx(ui.yourAnswers, lang)}:</span>
      {items.map((i) => (
        <button key={i.k} type="button" onClick={() => onEdit(i.k)} className="inline-flex min-h-9 items-center gap-1 rounded-full border border-line bg-white px-2.5 font-semibold text-teal hover:bg-sage" title={tx(ui.change, lang)}>
          {tx(ui.stageNames[i.k], lang).replace(/\s*\(.*\)/, "")}: {i.label}
        </button>
      ))}
    </div>
  );
}
