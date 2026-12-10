"use client";

import {
  ArrowLeft, BookOpen, ClipboardList, Flag, HandHeart, HelpCircle, Layers, LibraryBig, MessageCircleHeart, Phone, Scale, Search, SendHorizontal,
  ShieldCheck, Trash2, UsersRound, WifiOff, Wrench, X, type LucideIcon,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { Component, useCallback, useEffect, useMemo, useReducer, useRef, useState, useSyncExternalStore, type ComponentType, type ReactNode } from "react";
import { formatDate, pick } from "@/components/legal/shared";
import { RotatingWords } from "@/components/resources/Scenes";
import { tx, useLang } from "@/components/resources/shared";
import { classifyLocal, classifyRemote, ClassifyTimeout } from "@/lib/chat/classify";
import { answerLabel, say, sentenceStarters, starters } from "@/lib/chat/copy";
import { detectCrisis } from "@/lib/chat/crisis";
import { initialState, reducer, type EditKey } from "@/lib/chat/machine";
import { maybeIdentifier, scrubPII } from "@/lib/chat/pii";
import { buildPlan, recommend, type Need, type PlanStep } from "@/lib/chat/plan";
import { replyTo } from "@/lib/chat/reply";
import type { AgeBand, Bi, ChatMessage, Gender, Mood, Safety, ToolId, Who } from "@/lib/chat/types";
import { privacy, tools, ui } from "@/lib/chat/ui";
import { emergencyContacts } from "@/lib/emergency";
import { routes } from "@/lib/routes";
import { BondhuFace } from "./BondhuFace";
import { HowBondhuHelps, WriteTips } from "./SideCards";
import { useChatData } from "./data";
import { MessageList } from "./Messages";
import { CrisisScreen, EndSession, PrivacyContent, Sheet } from "./Overlays";
import { AnswersLine, ClassifyCard, LawCards, PlanDashboard, StepIndicator } from "./Panels";
import type { ToolProps } from "./tools/types";
import { fetchLaws } from "@/lib/chat/laws";

/** Optional ML service (ARCHITECTURE.md §6). When unset, everything runs on the device. */
const CLASSIFIER_URL = process.env.NEXT_PUBLIC_CLASSIFIER_URL || "";
/** Optional gateway for sourced law rows (/api/plan). When unset, no law card is shown. */
const API_URL = process.env.NEXT_PUBLIC_API_URL || "";

/* ------------------------------------------------------------------ lazy tools */

const loading = () => <p className="p-4 text-[14px] text-muted">…</p>;
const toolModules: Record<ToolId, ComponentType<ToolProps>> = {
  evidence: dynamic(() => import("./tools/EvidenceTool"), { ssr: false, loading }),
  takedown: dynamic(() => import("./tools/TakedownTool"), { ssr: false, loading }),
  complaint: dynamic(() => import("./tools/ComplaintTool"), { ssr: false, loading }),
  help: dynamic(() => import("./tools/HelpTool"), { ssr: false, loading }),
  library: dynamic(() => import("./tools/LibraryTool"), { ssr: false, loading }),
  family: dynamic(() => import("./tools/FamilyTool"), { ssr: false, loading }),
};
const toolIcons: Record<ToolId, LucideIcon> = { evidence: ClipboardList, takedown: Flag, complaint: BookOpen, help: HandHeart, library: LibraryBig, family: UsersRound };
const toolTones: Record<ToolId, string> = { evidence: "bg-mint", takedown: "bg-peach", complaint: "bg-sun/60", help: "bg-sage", library: "bg-cream-2", family: "bg-peach" };

/** If a tool fails to load or crashes, the chat keeps working and says so kindly. */
class ToolBoundary extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

const now = () => Date.now();

/* ------------------------------------------------------------------ small hooks */

const subscribeOnline = (cb: () => void) => {
  window.addEventListener("online", cb);
  window.addEventListener("offline", cb);
  return () => {
    window.removeEventListener("online", cb);
    window.removeEventListener("offline", cb);
  };
};
const useOnline = () => useSyncExternalStore(subscribeOnline, () => navigator.onLine, () => true);

/** Keeps the chat exactly one screen tall under the sticky site header. */
function useHeaderHeight() {
  const [h, setH] = useState(104);
  useEffect(() => {
    const el = document.querySelector("header");
    if (!el) return;
    const ro = new ResizeObserver(() => setH(Math.round(el.getBoundingClientRect().height)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return h;
}

/* ------------------------------------------------------------------ main */

export function ChatExperience() {
  const lang = useLang();
  const t = useTranslations();
  const { resources } = useChatData();
  const [state, dispatch] = useReducer(reducer, 0, initialState);
  const [draft, setDraft] = useState("");
  const [typing, setTyping] = useState(false);
  const [thinking, setThinking] = useState(false);
  const [nod, setNod] = useState(false);
  const [stuck, setStuck] = useState(false);
  const [tool, setTool] = useState<ToolId | null>(null);
  const [panel, setPanel] = useState<"plan" | "tools">("plan");
  const [sheet, setSheet] = useState<null | "privacy" | "plan" | "tools" | "help" | "end" | "clear">(null);
  const [remindedId, setRemindedId] = useState(false);
  const input = useRef<HTMLTextAreaElement>(null);
  const timers = useRef<number[]>([]);
  // bumped per classification and on clear: a late remote answer for an older story is dropped
  const classifyRun = useRef(0);
  const lawsRun = useRef(0); // bumped on every confirm and on clear-all, so only the latest law answer lands
  // "I just want to talk": no categorising, but the safety/who/age/gender questions still run first
  const talkOnly = useRef(false);
  // the person has seen the crisis screen and chosen to continue
  const crisisSeen = useRef(false);
  const online = useOnline();
  const hdr = useHeaderHeight();

  const later = useCallback((fn: () => void, ms: number) => {
    timers.current.push(window.setTimeout(fn, ms));
  }, []);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  /* ---------- plan (derived — recalculates automatically when answers such as age change) */
  const planned = state.messages.some((m) => m.card === "plan");
  const baseSteps = useMemo(() => (planned ? buildPlan(state.types, state.ctx, resources) : []), [planned, state.types, state.ctx, resources]);
  const steps = useMemo(() => {
    if (!state.order) return baseSteps;
    const pos = (s: PlanStep) => {
      const i = state.order!.indexOf(s.id);
      return i < 0 ? 999 : i;
    };
    return [...baseSteps].sort((a, b) => pos(a) - pos(b));
  }, [baseSteps, state.order]);
  const recs = useMemo(() => (planned ? recommend(state.types, state.ctx, resources, steps) : []), [planned, state.types, state.ctx, resources, steps]);
  const doneCount = steps.filter((s) => state.stepStatus[s.id] === "done").length;

  /* ---------- Bondhu's face */
  const disclosed = state.messages.some((m) => m.from === "user" && (state.stage === "understand" || state.stage === "free" || state.stage === "plan"));
  const mood: Mood = state.crisis ? "crisis" : thinking ? "thinking" : nod ? "confirming" : typing ? "typing" : state.stage === "story" || state.stage === "free" ? "listening" : "idle";
  const warm = !disclosed;
  const confirmNod = () => {
    setNod(true);
    later(() => setNod(false), 900);
  };

  /* ---------- answering the optional questions */
  const answer = (key: "safety" | "who" | "age" | "gender", value: Safety | Who | AgeBand | Gender | null, label: Bi) => {
    const l = tx(label, lang);
    const n = now();
    if (key === "safety") dispatch({ type: "answerSafety", value: value as Safety, label: l, now: n });
    if (key === "who") dispatch({ type: "answerWho", value: value as Who | null, label: l, now: n });
    if (key === "age") dispatch({ type: "answerAge", value: value as AgeBand | null, label: l, now: n });
    if (key === "gender") dispatch({ type: "answerGender", value: value as Gender | null, label: l, now: n });
    confirmNod();
  };

  /* ---------- classification */
  const classify = (scrubbed: string) => {
    dispatch({ type: "classifyStart" });
    if (CLASSIFIER_URL && navigator.onLine) {
      const run = ++classifyRun.current;
      classifyRemote(CLASSIFIER_URL, scrubbed)
        .then((result) => {
          if (run === classifyRun.current) dispatch({ type: "classifyDone", result, now: now() });
        })
        .catch((e) => {
          if (run !== classifyRun.current) return;
          if (e instanceof ClassifyTimeout) dispatch({ type: "classifyFail", reason: "timeout", now: now() });
          else {
            const local = classifyLocal(scrubbed);
            dispatch(local.length ? { type: "classifyDone", result: local, now: now() } : { type: "classifyFail", reason: "failed", now: now() });
          }
        });
      return;
    }
    later(() => dispatch({ type: "classifyDone", result: classifyLocal(scrubbed), now: now() }), 650);
  };

  const confirmTypes = (types: Parameters<typeof ClassifyCard>[0]["onConfirm"] extends (t: infer T) => void ? T : never) => {
    dispatch({ type: "confirmTypes", types, now: now() });
    confirmNod();
    later(() => dispatch({ type: "bondhu", text: ui.recsTitle, card: "recs", now: now() }), 500);
    later(() => dispatch({ type: "bondhu", text: say.free, now: now() }), 900);
    const run = ++lawsRun.current;
    if (API_URL && types.length) {
      fetchLaws(API_URL, types, state.ctx).then((laws) => {
        if (run === lawsRun.current && laws.length) dispatch({ type: "bondhu", text: say.lawsIntro, card: "laws", laws, now: now() });
      });
    }
  };

  useEffect(() => {
    if (state.stage !== "understand" || !talkOnly.current) return;
    talkOnly.current = false;
    confirmTypes([]);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- run once on reaching "understand"; confirmTypes is recreated each render
  }, [state.stage]);

  /* ---------- sending text */
  const send = (raw: string) => {
    const text = raw.trim();
    if (!text) return;
    setDraft("");
    setStuck(false);
    dispatch({ type: "userText", text, now: now() });
    const crisis = detectCrisis(text);
    // back from the crisis screen, a story describing the abuse ("he forced me…") must be able to move on instead of
    // looping. Only "danger" wording is let through, once, at the story; self-harm always shows the crisis screen.
    if (crisis && !(crisis === "danger" && crisisSeen.current && state.stage === "story")) {
      dispatch({ type: "crisis", kind: crisis });
      return;
    }
    crisisSeen.current = false;
    const scrub = scrubPII(text);
    if (scrub.found.length) dispatch({ type: "bondhu", text: say.scrubbed, now: now() });
    else if (!remindedId && maybeIdentifier(text)) {
      setRemindedId(true);
      dispatch({ type: "bondhu", text: say.maybeId, now: now() });
    }

    if (state.stage === "story") {
      dispatch({ type: "bondhu", text: say.thanks, now: now() });
      classify(scrub.text);
      dispatch({ type: "storyDone", now: now() });
      return;
    }
    if (state.stage === "free") {
      setThinking(true);
      later(() => {
        const r = replyTo(scrub.text, resources, state.turns, state.ctx.age);
        dispatch({ type: "bondhu", text: r.text, resIds: r.resIds, tool: r.tool, now: now() });
        setThinking(false);
      }, 700);
    }
  };

  const pickStarter = (s: (typeof starters)[number]) => {
    const text = tx(s.text, lang);
    if (s.who === "other") dispatch({ type: "setCtx", ctx: { who: "other" } });
    dispatch({ type: "userText", text, now: now() });
    dispatch({ type: "bondhu", text: say.thanks, now: now() });
    if (!s.type && !s.who) {
      // "I just want to talk": no categorising; after the questions, straight to a gentle general plan + open conversation
      talkOnly.current = true;
      dispatch({ type: "storyDone", now: now() });
      return;
    }
    dispatch({ type: "classifyStart" });
    dispatch({ type: "storyDone", now: now() });
    later(() => dispatch({ type: "classifyDone", result: s.type ? [{ type: s.type, score: 0.9 }] : [], now: now() }), 450);
  };

  /* ---------- plan actions */
  const setStep = (id: Need, status: "todo" | "done" | "skipped") => {
    dispatch({ type: "step", id, status });
    if (status === "done") confirmNod();
  };
  const discuss = (s: PlanStep) => {
    dispatch({ type: "bondhu", text: { bn: `${s.title.bn} — ${s.body.bn} ${s.why.bn}`, en: `${s.title.en} — ${s.body.en} ${s.why.en}` }, resIds: [s.resId], tool: s.tool, now: now() });
    setSheet(null);
  };
  const openTool = (id: ToolId) => {
    setTool(id);
    setPanel("tools");
    if (window.matchMedia("(max-width: 1023px)").matches) setSheet("tools");
  };
  const toolResult = (r: { note: Bi; step?: Need }) => {
    dispatch({ type: "bondhu", text: lang === "bn" ? { bn: "টুলের ফলাফল", en: "Tool result" } : { bn: "টুলের ফলাফল", en: "Tool result" }, note: r.note, card: "tool-result", now: now() });
    // only the tool's confirmed success updates a step
    if (r.step && steps.some((s) => s.id === r.step)) dispatch({ type: "step", id: r.step, status: "done" });
  };

  const clearAll = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
    classifyRun.current++;
    lawsRun.current++;
    talkOnly.current = false;
    crisisSeen.current = false;
    setThinking(false);
    setDraft("");
    setTool(null);
    setPanel("plan");
    setStuck(false);
    setRemindedId(false);
    dispatch({ type: "clear", now: now() });
    setSheet(null);
    later(() => input.current?.focus(), 50);
  };

  const canType = (state.stage === "story" || state.stage === "free") && !state.editing;

  /* ---------- quick replies dock */
  const replyBtn = "min-h-12 rounded-full border border-teal/30 bg-white px-4 text-[14.5px] font-semibold text-teal shadow-soft transition hover:-translate-y-0.5 hover:border-teal hover:bg-sage";
  const skipBtn = "min-h-12 rounded-full px-4 text-[14px] font-semibold text-muted underline-offset-2 hover:text-teal hover:underline";
  const ask: EditKey | "safety" | null = state.editing ?? (["safety", "who", "age", "gender"].includes(state.stage) ? (state.stage as EditKey | "safety") : null);

  const dock = (() => {
    if (ask === "safety")
      return (
        <div className="flex flex-wrap gap-2" role="group" aria-label={tx(say.askSafety, lang)}>
          {(["safe", "unsure", "danger"] as Safety[]).map((v) => (
            <button key={v} type="button" onClick={() => answer("safety", v, answerLabel.safety[v])} className={v === "danger" ? "min-h-12 rounded-full border border-danger/40 bg-white px-4 text-[14.5px] font-semibold text-danger hover:bg-peach" : replyBtn}>
              {tx(answerLabel.safety[v], lang)}
            </button>
          ))}
        </div>
      );
    if (ask === "who" || ask === "age" || ask === "gender") {
      const opts = (ask === "who" ? ["self", "other"] : ask === "age" ? ["under18", "adult"] : ["woman", "man", "other"]) as string[];
      const labels = answerLabel[ask] as Record<string, Bi>;
      return (
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label={tx(ui.stageNames[ask], lang)}>
          {state.editing && <span className="w-full text-[12.5px] font-semibold text-muted">{tx(ui.change, lang)}: {tx(ui.stageNames[ask], lang)}</span>}
          {opts.map((v) => (
            <button key={v} type="button" onClick={() => answer(ask, v as never, labels[v])} className={replyBtn}>
              {tx(labels[v], lang)}
            </button>
          ))}
          <button type="button" onClick={() => answer(ask, null, answerLabel.skip)} className={skipBtn}>
            {tx(answerLabel.skip, lang)}
          </button>
          {state.editing && (
            <button type="button" onClick={() => dispatch({ type: "edit", key: null })} className={skipBtn}>
              {tx(ui.cancel, lang)}
            </button>
          )}
        </div>
      );
    }
    if (state.stage === "story")
      // Typing is the main path: chips sit in one swipeable row; the starters step aside while the user writes,
      // the help toggle stays so focus never falls to <body>.
      return (
        <div className="space-y-2">
          <div
            role="group"
            aria-label={lang === "bn" ? "শুরু করার উপায়" : "Ways to start"}
            className="-mx-1 flex snap-x gap-1.5 overflow-x-auto px-1 pb-1 [mask-image:linear-gradient(to_right,black_85%,transparent)] [scrollbar-width:thin] focus-within:[mask-image:none]"
            data-lenis-prevent
          >
            <button type="button" onClick={() => setStuck((v) => !v)} aria-expanded={stuck} className="inline-flex min-h-10 shrink-0 snap-start items-center gap-1.5 rounded-full bg-sun/60 px-3 text-[13px] font-bold whitespace-nowrap text-teal-dark">
              <HelpCircle className="size-4" aria-hidden="true" />
              {tx(ui.stuck, lang)}
            </button>
            {!draft.trim() && starters.map((s) => (
              <button key={s.text.en} type="button" onClick={() => pickStarter(s)} className="min-h-10 shrink-0 snap-start rounded-full border border-line bg-white px-3 text-[13px] font-semibold whitespace-nowrap text-teal-dark transition hover:border-teal/40 hover:bg-mint">
                {tx(s.text, lang)}
              </button>
            ))}
          </div>
          <AnimatePresence>
            {stuck && (
              <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
                <div className="rounded-2xl bg-cream-2 p-3">
                  <p className="text-[12.5px] text-muted">{tx(ui.stuckHint, lang)}</p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {sentenceStarters.map((s) => (
                      <button
                        key={s.en}
                        type="button"
                        onClick={() => {
                          setDraft(tx(s, lang).replace(/…$/, " "));
                          input.current?.focus();
                        }}
                        className="min-h-10 rounded-full border border-line bg-white px-3 text-[13px] font-semibold text-teal hover:bg-sage"
                      >
                        {tx(s, lang)}
                      </button>
                    ))}
                  </div>
                  <p className="mt-2 text-[12px] text-muted">{tx(ui.noPressure, lang)}</p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      );
    if (state.stage === "free")
      return (
        <div className="-mx-1 flex gap-1.5 overflow-x-auto overflow-y-hidden px-1 pb-1" data-lenis-prevent>
          {ui.freeChips.map((c) => (
            <button key={c.en} type="button" onClick={() => send(tx(c, lang))} className="min-h-10 shrink-0 rounded-full border border-line bg-white px-3 text-[13px] font-semibold text-teal hover:bg-sage">
              {tx(c, lang)}
            </button>
          ))}
        </div>
      );
    return null;
  })();

  /* ---------- message cards */
  const renderCard = (m: ChatMessage) => {
    if (m.card === "plan")
      return (
        <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-teal/20 bg-mint p-3">
          <Layers className="size-5 text-teal" aria-hidden="true" />
          <span className="text-[14px] font-bold text-teal-dark">
            {tx(ui.planTitle, lang)} · {doneCount.toLocaleString(lang === "bn" ? "bn-BD" : "en")}/{steps.length.toLocaleString(lang === "bn" ? "bn-BD" : "en")} {tx(ui.doneOf, lang)}
          </span>
          <button type="button" onClick={() => (window.matchMedia("(max-width: 1023px)").matches ? setSheet("plan") : (setPanel("plan"), setTool(null)))} className="ml-auto min-h-11 rounded-full bg-teal px-4 text-[13.5px] font-bold text-white hover:bg-teal-600">
            {tx(ui.openPlan, lang)}
          </button>
        </div>
      );
    if (m.card === "laws" && m.laws?.length) return <LawCards laws={m.laws} />;
    if (m.card === "recs")
      return recs.length ? (
        <div className="grid gap-2 sm:grid-cols-2">
          {recs.map((r) => (
            <div key={r.id} className="rounded-2xl border border-line bg-white p-3">
              <p className="text-[14px] font-bold text-heading">{tx(r.title, lang)}</p>
              <p className="line-clamp-2 text-[12.5px] text-muted">{tx(r.summary, lang)}</p>
              <p className="mt-1 text-[11.5px] text-teal">
                {lang === "bn" ? "সূত্র" : "Source"}: {pick(r.source?.authority, lang)} · {r.checkedOn ? formatDate(r.checkedOn, lang) : ""}
              </p>
              <button type="button" onClick={() => dispatch({ type: "bondhu", text: r.title, resIds: [r.id], now: now() })} className="mt-1.5 min-h-10 rounded-full bg-sage px-3 text-[12.5px] font-bold text-teal hover:bg-mint">
                {tx(ui.open, lang)}
              </button>
            </div>
          ))}
        </div>
      ) : (
        <p className="text-[13px] text-muted">{tx(ui.recsEmpty, lang)}</p>
      );
    if (m.tool)
      return (
        <button type="button" onClick={() => openTool(m.tool!)} className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-teal px-4 text-[13.5px] font-bold text-white">
          <Wrench className="size-4" aria-hidden="true" />
          {tx(ui.openTool, lang)}: {tx(tools[m.tool].name, lang)}
        </button>
      );
    return null;
  };

  /* ---------- tools panel */
  const ToolView = tool ? toolModules[tool] : null;
  const toolsPanel = (
    <div className="space-y-3">
      {tool && ToolView ? (
        <>
          <button type="button" onClick={() => setTool(null)} className="inline-flex min-h-11 items-center gap-1.5 rounded-full px-2 text-[13.5px] font-semibold text-teal hover:bg-sage">
            <ArrowLeft className="size-4" aria-hidden="true" />
            {tx(ui.back, lang)}
          </button>
          <h3 className="text-[18px] font-bold text-heading">{tx(tools[tool].name, lang)}</h3>
          <ToolBoundary key={tool} fallback={<p className="rounded-2xl bg-sun/40 p-3 text-[14px] text-teal-dark">{tx(ui.toolUnavailable, lang)}</p>}>
            <ToolView age={state.ctx.age} onAge={(a) => dispatch({ type: "setCtx", ctx: { age: a } })} onResult={toolResult} />
          </ToolBoundary>
        </>
      ) : (
        <ul className="grid gap-2">
          {(Object.keys(tools) as ToolId[]).map((id, i) => {
            const Icon = toolIcons[id];
            return (
              <motion.li key={id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}>
                <button type="button" onClick={() => openTool(id)} className={`group flex w-full items-start gap-3 rounded-2xl border border-line p-3 text-left transition hover:-translate-y-0.5 hover:shadow-soft ${toolTones[id]}`}>
                  <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-white text-teal shadow-soft transition-transform group-hover:-rotate-6">
                    <Icon className="size-5" aria-hidden="true" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[14.5px] font-bold text-heading">{tx(tools[id].name, lang)}</span>
                    <span className="block text-[12.5px] leading-snug text-ink/80">{tx(tools[id].short, lang)}</span>
                    <span className="mt-0.5 block text-[11.5px] text-muted">
                      {tx(ui.whenHelps, lang)}: {tx(tools[id].when, lang)}
                    </span>
                  </span>
                  <span className="self-center rounded-full bg-white px-2.5 py-1 text-[12px] font-bold text-teal">{tx(ui.open, lang)}</span>
                </button>
              </motion.li>
            );
          })}
        </ul>
      )}
    </div>
  );

  const planPanel = (
    <PlanDashboard
      steps={steps}
      status={state.stepStatus}
      recs={recs}
      ctxLine={<AnswersLine state={state} onEdit={(k) => { dispatch({ type: "edit", key: k }); setSheet(null); }} />}
      onStatus={setStep}
      onMove={(id, dir) => dispatch({ type: "move", id, dir, current: steps.map((s) => s.id) })}
      onDiscuss={discuss}
      onTool={openTool}
    />
  );

  /* ---------- help (left column / mobile sheet) */
  const emergencyCard = (
    <div className="rounded-3xl bg-teal-dark p-3.5 text-white shadow-lift">
        <p className="text-[13.5px] font-bold">{tx(ui.help, lang)}</p>
        <ul className="mt-2 space-y-1.5">
          {emergencyContacts
            .filter((c) => c.id !== "pcsw")
            .map((c, i) => (
              <li key={c.id}>
                <a href={`tel:${c.tel}`} className={`flex min-h-11 items-center justify-between gap-2 rounded-2xl px-3 text-[12.5px] font-semibold ${i === 0 ? "bg-danger" : "bg-white/10 hover:bg-white/20"}`}>
                  <span className="min-w-0 truncate">{t(`emergencyNumbers.${c.id}`)}</span>
                  <span className="flex shrink-0 items-center gap-1 text-[15px] font-bold">
                    <Phone className="size-3.5" aria-hidden="true" />
                    {c.display}
                  </span>
                </a>
              </li>
            ))}
        </ul>
      </div>
  );
  const helpNav = (extra: ReactNode) => (
    <div className="space-y-2">
      {extra}
      <nav aria-label={lang === "bn" ? "আরও সহায়তা" : "More help"} className="rounded-2xl border border-line bg-white p-1.5">
        {[
          { href: routes.resources, Icon: Search, label: { bn: "রিসোর্স ও হেল্পলাইন", en: "Resources & helplines" } },
          { href: routes.legal, Icon: Scale, label: { bn: "আইন ও অধিকার", en: "Law and rights" } },
          { href: routes.help, Icon: HandHeart, label: { bn: "কীভাবে সাহায্য পাবেন", en: "How to get help" } },
        ].map((l) => (
          <Link key={l.href} href={l.href} className="flex min-h-9 items-center gap-2 rounded-xl px-2.5 text-[12.5px] font-semibold text-heading hover:bg-sage">
            <l.Icon className="size-3.5 text-teal" aria-hidden="true" />
            {tx(l.label, lang)}
          </Link>
        ))}
        <button type="button" onClick={() => setSheet("privacy")} className="flex min-h-9 w-full items-center gap-2 rounded-xl px-2.5 text-left text-[12.5px] font-semibold text-heading hover:bg-sage">
          <ShieldCheck className="size-3.5 text-teal" aria-hidden="true" />
          {tx(privacy.title, lang)}
        </button>
      </nav>
      <figure className="relative overflow-hidden rounded-2xl border border-line bg-white p-1 shadow-soft [@media(max-height:860px)]:hidden">
        <Image src="/illustrations/resources/meadow.webp" alt="" width={880} height={485} sizes="260px" className="h-28 w-full rounded-xl object-cover" />
        <figcaption className="px-1.5 pb-1 pt-1.5 text-[11.5px] font-semibold text-teal-dark">
          {lang === "bn" ? "আপনার কথা শুনছি — দোষ ছাড়াই।" : "Listening to you — without blame."}
        </figcaption>
      </figure>
    </div>
  );

  /* ---------- welcome (scrolls away with the conversation) */
  const welcome = (
    <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }} className="mx-auto mb-3 max-w-[720px]">
      {/* compact: one strip so the conversation, not the banner, owns the panel */}
      <div className="relative overflow-hidden rounded-2xl border border-line bg-linear-to-br from-mint via-cream-2 to-peach px-3 py-2.5">
        <div className="flex items-start gap-3">
          <div className="relative hidden w-12 shrink-0 sm:block" aria-hidden="true">
            <div className="overflow-hidden rounded-xl border-2 border-white shadow-soft">
              <Image src="/illustrations/resources/laptop.webp" alt="" width={759} height={822} sizes="48px" priority className="h-auto w-full" />
            </div>
          </div>
          <div className="min-w-0 flex-1">
            <h1 className="text-[clamp(1rem,1.6vw,1.15rem)] font-bold leading-snug text-heading">
              {tx(ui.heroLead, lang)} <RotatingWords words={ui.heroWords.map((w) => tx(w, lang))} />
            </h1>
            <details className="group mt-1">
              <summary className="inline-flex min-h-8 cursor-pointer list-none items-center gap-1.5 rounded-full bg-white px-2.5 text-[12px] font-semibold text-teal shadow-soft">
                <HelpCircle className="size-3.5" aria-hidden="true" />
                {tx(ui.how, lang)}
              </summary>
              <ol className="mt-2 space-y-1.5">
                {ui.howItems.map((h, i) => (
                  <li key={h.en} className="flex gap-2 rounded-2xl bg-white/80 p-2.5 text-[13.5px] leading-snug text-ink">
                    <span className="grid size-6 shrink-0 place-items-center rounded-full bg-teal text-[12px] font-bold text-white">{(i + 1).toLocaleString(lang === "bn" ? "bn-BD" : "en")}</span>
                    {tx(h, lang)}
                  </li>
                ))}
              </ol>
            </details>
            <p className="mt-1 flex items-center gap-1.5 text-[11.5px] text-muted">
              <ShieldCheck className="size-3.5 shrink-0 text-teal" aria-hidden="true" />
              {tx(privacy.items[0], lang)}
            </p>
          </div>
        </div>
      </div>
    </motion.div>
  );

  /* ---------- crisis replaces the chat */
  if (state.crisis)
    return (
      <div className="min-h-[60dvh] bg-cream">
        <CrisisScreen kind={state.crisis} onSafe={() => {
            crisisSeen.current = true;
            dispatch({ type: "safeAgain", now: now() });
          }} />
      </div>
    );

  const status = thinking ? ui.statusThinking : typing ? ui.statusTyping : ui.status;

  return (
    <div className="mx-auto flex w-full max-w-[1500px] gap-4 px-0 sm:px-3 lg:px-5 lg:py-3" style={{ height: `calc(100dvh - ${hdr}px)` }}>
      {/* left: support & help */}
      <aside className="hidden w-[240px] shrink-0 overflow-y-auto [scrollbar-width:none] xl:block [&::-webkit-scrollbar]:hidden" data-lenis-prevent aria-label={lang === "bn" ? "সহায়ক কোণ" : "Support corner"}>
        {helpNav(
          <>
            <HowBondhuHelps />
            <WriteTips />
          </>,
        )}
      </aside>

      {/* centre: conversation */}
      <section aria-label={lang === "bn" ? "বন্ধুর সাথে কথোপকথন" : "Conversation with Bondhu"} className="flex min-w-0 flex-1 flex-col overflow-hidden bg-cream-2 sm:rounded-[28px] sm:border sm:border-line sm:shadow-soft">
        {/* header */}
        <header className="flex items-center gap-2.5 border-b border-line bg-white/90 px-3 py-2 backdrop-blur sm:px-4">
          <BondhuFace size={44} mood={mood} warm={warm} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-[15.5px] font-bold text-heading">
              <span className="sm:hidden">{lang === "bn" ? "বন্ধু" : "Bondhu"}</span>
              <span className="hidden sm:inline">{tx(ui.name, lang)}</span>
            </p>
            <p className="truncate text-[12.5px] text-muted" aria-live="polite">
              {tx(status, lang)}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-1">
            <button type="button" onClick={() => setSheet("help")} className="grid size-11 place-items-center rounded-full bg-peach text-danger" aria-label={tx(ui.help, lang)} title={tx(ui.help, lang)}>
              <Phone className="size-4.5" aria-hidden="true" />
            </button>
            <button type="button" onClick={() => setSheet("plan")} className="relative grid size-11 place-items-center rounded-full text-teal hover:bg-sage lg:hidden" aria-label={tx(ui.plan, lang)} title={tx(ui.plan, lang)}>
              <Layers className="size-4.5" aria-hidden="true" />
              {steps.length > 0 && <span className="absolute right-1 top-1 grid size-4 place-items-center rounded-full bg-coral text-[10px] font-bold text-white">{steps.length.toLocaleString(lang === "bn" ? "bn-BD" : "en")}</span>}
            </button>
            <button type="button" onClick={() => setSheet("tools")} className="grid size-11 place-items-center rounded-full text-teal hover:bg-sage lg:hidden" aria-label={tx(ui.tools, lang)} title={tx(ui.tools, lang)}>
              <Wrench className="size-4.5" aria-hidden="true" />
            </button>
            <button type="button" onClick={() => setSheet("privacy")} className="inline-flex min-h-11 items-center gap-1.5 rounded-full px-2.5 text-[13px] font-semibold text-teal hover:bg-sage" aria-label={tx(ui.privacy, lang)}>
              <ShieldCheck className="size-4.5" aria-hidden="true" />
              <span className="hidden sm:inline">{tx(ui.privacy, lang)}</span>
            </button>
            <button type="button" onClick={() => setSheet("clear")} className="inline-flex min-h-11 items-center gap-1.5 rounded-full px-2.5 text-[13px] font-semibold text-muted hover:bg-sage hover:text-teal" aria-label={tx(ui.clear, lang)}>
              <Trash2 className="size-4.5" aria-hidden="true" />
              <span className="hidden md:inline">{tx(ui.clear, lang)}</span>
            </button>
          </div>
        </header>

        <div className="border-b border-line/70 bg-white/60 pb-4 pt-2">
          <StepIndicator state={state} onEdit={(k) => dispatch({ type: "edit", key: k })} />
        </div>

        {!online && (
          <p className="flex items-center gap-2 bg-sun/60 px-4 py-2 text-[13px] font-semibold text-teal-dark" role="status">
            <WifiOff className="size-4" aria-hidden="true" />
            {tx(ui.offline, lang)}
          </p>
        )}

        <MessageList
          messages={state.messages}
          mood={mood}
          thinking={thinking}
          warm={warm}
          welcome={welcome}
          renderCard={renderCard}
          footer={
            state.stage === "understand" ? (
              <div className="space-y-2">
                <ClassifyCard key={`${state.classify}-${state.suggestions.map((s) => s.type).join()}`} status={state.classify} suggestions={state.suggestions} onConfirm={confirmTypes} />
              </div>
            ) : planned && state.stage === "free" ? (
              <div className="flex flex-wrap justify-center gap-2">
                <button type="button" onClick={() => dispatch({ type: "chooseAgain" })} className="min-h-11 rounded-full border border-line bg-white px-4 text-[13px] font-semibold text-teal hover:bg-sage">
                  {tx(ui.chooseAgain, lang)}
                </button>
                <button type="button" onClick={() => setSheet("end")} className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-sun px-4 text-[13px] font-bold text-teal-dark">
                  <MessageCircleHeart className="size-4" aria-hidden="true" />
                  {tx(ui.end, lang)}
                </button>
              </div>
            ) : null
          }
        />

        {/* dock + composer */}
        <div className="border-t border-line bg-white/90 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-2.5 backdrop-blur sm:px-4">
          <div className="mx-auto max-w-[720px] space-y-2">
            {dock}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (canType) send(draft);
              }}
              className="flex items-end gap-2"
            >
              <label htmlFor="chat-input" className="sr-only">
                {tx(ui.inputLabel, lang)}
              </label>
              <textarea
                id="chat-input"
                ref={input}
                rows={1}
                value={draft}
                disabled={!canType}
                onChange={(e) => {
                  setDraft(e.target.value);
                  setTyping(true);
                }}
                onFocus={() => setTyping(true)}
                onBlur={() => setTyping(false)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    if (canType) send(draft);
                  }
                }}
                placeholder={tx(canType ? ui.placeholder : ui.placeholderWait, lang)}
                aria-describedby="chat-pii"
                className="max-h-36 min-h-12 flex-1 resize-none rounded-3xl border border-line bg-cream-2 px-4 py-3 text-[15.5px] leading-snug text-ink outline-none transition focus:border-teal focus:bg-white disabled:cursor-not-allowed disabled:opacity-60 [field-sizing:content]"
              />
              <button type="submit" disabled={!canType || !draft.trim()} className="grid size-12 shrink-0 place-items-center rounded-full bg-teal text-white shadow-soft transition hover:bg-teal-600 disabled:opacity-40" aria-label={tx(ui.send, lang)}>
                <SendHorizontal className="size-5" aria-hidden="true" />
              </button>
            </form>
            <p id="chat-pii" className="text-[11.5px] text-muted">
              {tx(ui.piiNote, lang)}
              {/* the story is the one message sent off the device: say so before it is sent */}
              {CLASSIFIER_URL && online && state.stage === "story" && <> {tx(ui.remoteNote, lang)}</>}
            </p>
          </div>
        </div>
      </section>

      {/* right: plan & tools */}
      <aside className="hidden w-[360px] shrink-0 flex-col overflow-hidden rounded-[28px] border border-line bg-white/70 shadow-soft lg:flex xl:w-[390px]" aria-label={tx(ui.plan, lang)}>
        <div className="flex gap-1 border-b border-line p-2" role="tablist">
          {(["plan", "tools"] as const).map((p) => (
            <button key={p} type="button" role="tab" aria-selected={panel === p} onClick={() => setPanel(p)} className={`relative min-h-11 flex-1 rounded-2xl text-[14px] font-bold transition ${panel === p ? "text-white" : "text-teal hover:bg-sage"}`}>
              {panel === p && <motion.span layoutId="chat-panel-pill" className="absolute inset-0 rounded-2xl bg-teal" transition={{ type: "spring", stiffness: 300, damping: 30 }} />}
              <span className="relative">{tx(p === "plan" ? ui.plan : ui.tools, lang)}</span>
            </button>
          ))}
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-3.5" data-lenis-prevent role="tabpanel">
          {panel === "plan" ? planPanel : toolsPanel}
        </div>
      </aside>

      {/* sheets */}
      <Sheet open={sheet === "privacy"} onClose={() => setSheet(null)} title={tx(privacy.title, lang)}>
        <PrivacyContent remote={!!CLASSIFIER_URL} />
        <button type="button" onClick={() => setSheet("clear")} className="mt-4 inline-flex min-h-12 items-center gap-1.5 rounded-full border border-line bg-white px-4 text-[14px] font-semibold text-teal hover:bg-sage">
          <Trash2 className="size-4.5" aria-hidden="true" />
          {tx(ui.clear, lang)}
        </button>
      </Sheet>
      <Sheet open={sheet === "plan"} onClose={() => setSheet(null)} title={tx(ui.planTitle, lang)}>
        {planPanel}
      </Sheet>
      <Sheet open={sheet === "tools"} onClose={() => setSheet(null)} title={tool ? tx(tools[tool].name, lang) : tx(ui.toolsTitle, lang)} wide>
        {toolsPanel}
      </Sheet>
      <Sheet open={sheet === "help"} onClose={() => setSheet(null)} title={tx(ui.help, lang)}>
        {helpNav(emergencyCard)}
      </Sheet>
      <Sheet open={sheet === "end"} onClose={() => setSheet(null)} title={tx(ui.end, lang)} side="center">
        <EndSession steps={steps} status={state.stepStatus} types={state.types} onClear={clearAll} onBack={() => setSheet(null)} />
      </Sheet>
      <Sheet open={sheet === "clear"} onClose={() => setSheet(null)} title={tx(ui.clear, lang)} side="center">
        <p className="text-[15px] leading-relaxed text-ink">{tx(ui.clearConfirm, lang)}</p>
        <div className="mt-4 flex flex-wrap gap-2">
          <button type="button" data-autofocus onClick={() => setSheet(null)} className="min-h-12 rounded-full border border-line bg-white px-5 text-[14.5px] font-semibold text-teal">
            {tx(ui.cancel, lang)}
          </button>
          <button type="button" onClick={clearAll} className="inline-flex min-h-12 items-center gap-1.5 rounded-full bg-teal px-5 text-[14.5px] font-bold text-white">
            <X className="size-4.5" aria-hidden="true" />
            {tx(ui.yesClear, lang)}
          </button>
        </div>
      </Sheet>
    </div>
  );
}
