"use client";

import { ArrowRight, Heart, Lightbulb, Lock, RotateCcw, SendHorizontal } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { BondhuFace, ThinkingDots } from "@/components/chat/BondhuFace";
import { useLang } from "@/components/resources/shared";
import { useReducedMotionSafe } from "@/hooks/useReducedMotionSafe";
import { detectCrisis } from "@/lib/chat/crisis";
import { coach, coachUi, script, type Feedback } from "@/lib/family/coach";
import type { Bi } from "@/lib/legal/types";
import { routes } from "@/lib/routes";

type Msg = { id: number; from: "loved" | "user" | "coach"; text: Bi | string; tone?: Feedback["tone"] | "danger" | "info"; better?: Bi };

/**
 * Family Coach — practise what to say in a chat that looks like Bondhu's. A fictional loved one
 * speaks; after each reply Bondhu adds a short, kind note. Everything stays in this component's
 * memory: nothing is stored, sent or logged.
 */
export function PracticeChat({ seed, onSeedUsed }: { seed: string | null; onSeedUsed: () => void }) {
  const lang = useLang();
  const reduce = useReducedMotionSafe();
  const [msgs, setMsgs] = useState<Msg[]>(() => [
    { id: 1, from: "coach", text: coachUi.intro, tone: "info" },
    { id: 2, from: "loved", text: script[0].line },
  ]);
  const [turn, setTurn] = useState(0);
  const [busy, setBusy] = useState(false);
  const [draft, setDraft] = useState("");
  const done = turn >= script.length;
  const box = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const timers = useRef<number[]>([]);
  const seq = useRef(2);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  // keep the latest message in view (inside the chat box only — the page doesn't jump)
  useEffect(() => {
    box.current?.scrollTo({ top: box.current.scrollHeight, behavior: reduce ? "auto" : "smooth" });
  }, [msgs, busy, reduce]);
  // a phrase sent from a "practise saying it" button lands in the input, ready to send
  const [lastSeed, setLastSeed] = useState<string | null>(null);
  if (seed && seed !== lastSeed) {
    setLastSeed(seed);
    setDraft(seed);
  } else if (!seed && lastSeed) {
    setLastSeed(null);
  }
  useEffect(() => {
    if (!seed) return;
    input.current?.focus({ preventScroll: true });
    onSeedUsed();
  }, [seed, onSeedUsed]);

  const push = (m: Omit<Msg, "id">) => setMsgs((list) => [...list, { ...m, id: ++seq.current }]);
  const later = (fn: () => void, ms: number) => timers.current.push(window.setTimeout(fn, ms));

  const send = (raw: string) => {
    const text = raw.trim();
    if (!text || busy || done) return;
    setDraft("");
    push({ from: "user", text });
    setBusy(true);
    if (detectCrisis(text)) {
      later(() => {
        push({ from: "coach", text: coachUi.danger, tone: "danger" });
        setBusy(false);
      }, 500);
      return;
    }
    const fb = coach(text, turn);
    later(() => push({ from: "coach", text: fb.text, tone: fb.tone, better: fb.better }), 650);
    const next = turn + 1;
    later(() => {
      if (next < script.length) push({ from: "loved", text: script[next].line });
      else push({ from: "coach", text: coachUi.done, tone: "good" });
      setTurn(next);
      setBusy(false);
    }, 1500);
  };

  const restart = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
    seq.current = 2;
    setMsgs([
      { id: 1, from: "coach", text: coachUi.intro, tone: "info" },
      { id: 2, from: "loved", text: script[0].line },
    ]);
    setTurn(0);
    setBusy(false);
    setDraft("");
  };

  const say = (t: Bi | string) => (typeof t === "string" ? t : t[lang]);
  const progress = Math.min(turn, script.length);

  return (
    <div className="flex h-[34rem] flex-col overflow-hidden rounded-[28px] border border-line bg-cream-2 shadow-lift">
      {/* header, like the Bondhu chat */}
      <div className="flex items-center gap-2.5 border-b border-line bg-white/90 px-4 py-2.5">
        <BondhuFace size={40} mood={busy ? "thinking" : "listening"} warm />
        <div className="min-w-0 flex-1">
          <p className="truncate text-[15px] font-bold text-heading">{coachUi.title[lang]}</p>
          <p className="truncate text-[12px] text-muted" aria-live="polite">
            {busy ? (lang === "bn" ? "একটু ভাবছি…" : "Thinking…") : coachUi.privacy[lang]}
          </p>
        </div>
        <button type="button" onClick={restart} className="inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-full px-3 text-[12.5px] font-semibold text-teal hover:bg-sage" aria-label={coachUi.restart[lang]}>
          <RotateCcw className="size-4" aria-hidden="true" />
          <span className="hidden sm:inline">{coachUi.restart[lang]}</span>
        </button>
      </div>
      {/* turn progress */}
      <div className="flex gap-1 bg-white/60 px-4 pb-2 pt-1.5" aria-hidden="true">
        {script.map((_, i) => (
          <span key={i} className={`h-1.5 flex-1 rounded-full transition-colors duration-300 ${i < progress ? "bg-teal" : i === progress ? "bg-teal/40" : "bg-line"}`} />
        ))}
      </div>

      {/* conversation */}
      <div ref={box} data-lenis-prevent role="log" aria-live="polite" aria-label={coachUi.title[lang]} className="min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain px-3 py-3 sm:px-4">
        <AnimatePresence initial={false}>
          {msgs.map((m) => (
            <motion.div key={m.id} initial={reduce ? false : { opacity: 0, y: 8, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.25 }} className={`flex gap-2 ${m.from === "user" ? "justify-end" : "justify-start"}`}>
              {m.from === "loved" && (
                <span className="grid size-8 shrink-0 place-items-center rounded-full bg-peach text-coral" aria-hidden="true">
                  <Heart className="size-4" />
                </span>
              )}
              {m.from === "coach" && <BondhuFace size={30} warm className="mt-0.5" />}
              <div className={`max-w-[85%] ${m.from === "user" ? "items-end" : ""}`}>
                {m.from === "loved" && <p className="mb-0.5 px-1 text-[11px] font-semibold text-muted">{coachUi.persona[lang]}</p>}
                {m.from === "coach" && m.tone !== "info" && <p className="mb-0.5 px-1 text-[11px] font-semibold text-teal">{coachUi.coachName[lang]}</p>}
                <div
                  className={`rounded-3xl px-4 py-2.5 text-[14.5px] leading-relaxed ${
                    m.from === "user"
                      ? "rounded-br-lg bg-teal text-white shadow-soft"
                      : m.from === "loved"
                        ? "rounded-bl-lg border border-line bg-white text-ink shadow-soft"
                        : m.tone === "try"
                          ? "rounded-bl-lg border border-coral/30 bg-peach text-teal-dark"
                          : m.tone === "danger"
                            ? "rounded-bl-lg border border-danger/30 bg-white text-ink"
                            : m.tone === "good"
                              ? "rounded-bl-lg border border-teal/20 bg-mint text-teal-dark"
                              : "rounded-bl-lg bg-white/70 text-[13.5px] text-muted"
                  }`}
                >
                  {say(m.text)}
                  {m.better && (
                    <span className="mt-2 flex items-start gap-1.5 rounded-2xl bg-white px-3 py-2 text-[14px] font-semibold text-teal-dark">
                      <Lightbulb className="mt-0.5 size-4 shrink-0 text-sun" aria-hidden="true" />
                      <span>
                        <span className="block text-[11px] font-bold text-teal">{coachUi.better[lang]}</span>
                        {m.better[lang]}
                      </span>
                    </span>
                  )}
                  {m.tone === "danger" && (
                    <Link href={routes.emergency} className="mt-2 inline-flex min-h-10 items-center gap-1 rounded-full bg-danger px-3 text-[13px] font-bold text-white">
                      {lang === "bn" ? "জরুরি সহায়তা" : "Emergency help"}
                      <ArrowRight className="size-3.5" aria-hidden="true" />
                    </Link>
                  )}
                </div>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
        {busy && (
          <div className="flex items-center gap-2">
            <BondhuFace size={30} mood="thinking" warm />
            <span className="rounded-3xl rounded-bl-lg border border-line bg-white px-4 py-3">
              <ThinkingDots />
            </span>
          </div>
        )}
      </div>

      {/* replies */}
      <div className="border-t border-line bg-white/90 px-3 pb-3 pt-2.5 sm:px-4">
        {!done ? (
          <div className="mb-2 flex flex-wrap gap-1.5">
            {script[turn].options.map((o) => (
              <button key={o.en} type="button" disabled={busy} onClick={() => send(o[lang])} className="min-h-10 rounded-2xl border border-teal/30 bg-white px-3 py-1.5 text-left text-[13px] font-semibold leading-snug text-teal-dark transition hover:-translate-y-0.5 hover:bg-mint disabled:opacity-50">
                {o[lang]}
              </button>
            ))}
          </div>
        ) : (
          <button type="button" onClick={restart} className="mb-2 inline-flex min-h-10 items-center gap-1.5 rounded-full bg-teal px-4 text-[13px] font-bold text-white">
            <RotateCcw className="size-4" aria-hidden="true" />
            {coachUi.restart[lang]}
          </button>
        )}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            send(draft);
          }}
          className="flex items-center gap-2"
        >
          <label htmlFor="coach-input" className="sr-only">{coachUi.placeholder[lang]}</label>
          <input
            id="coach-input"
            ref={input}
            value={draft}
            disabled={done}
            onChange={(e) => setDraft(e.target.value)}
            autoComplete="off"
            placeholder={coachUi.placeholder[lang]}
            className="min-h-12 min-w-0 flex-1 rounded-3xl border border-line bg-cream-2 px-4 text-[15px] text-ink outline-none transition focus:border-teal focus:bg-white disabled:opacity-60"
          />
          <button type="submit" disabled={!draft.trim() || busy || done} className="grid size-12 shrink-0 place-items-center rounded-full bg-teal text-white shadow-soft transition hover:bg-teal-600 disabled:opacity-40" aria-label={coachUi.send[lang]}>
            <SendHorizontal className="size-5" aria-hidden="true" />
          </button>
        </form>
        <p className="mt-1.5 flex items-center gap-1 text-[11px] text-muted">
          <Lock className="size-3" aria-hidden="true" />
          {coachUi.privacy[lang]}
        </p>
      </div>
    </div>
  );
}
