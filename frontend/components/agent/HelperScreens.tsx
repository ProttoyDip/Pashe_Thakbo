"use client";

import { useEffect, useState } from "react";
import { ApiRefusal, dangerOf, getJSON, postJSON, postSSE, type AbuseCode, type Danger, type S } from "@/lib/api/client";
import { setMemory, useMemory } from "@/lib/api/memory";
import { bi, btn, btnGhost, Busy, CallList, card, CrisisScreen, field, Page, Refusal, ReviewBadge, SourceLink, tx, useLang, useT } from "./ui";
import { digits } from "@/lib/i18n/digits";

/* ------------------------------------------------------------------ bystander: POST /api/bystander (SSE) */

const SITUATIONS: { id: S["BystanderIn"]["situation"]; label: S["Bi"] }[] = [
  { id: "leaked_photo", label: bi("কারো ছবি ছড়ানো হচ্ছে", "Someone's photo is being shared") },
  { id: "deepfake", label: bi("কারো নকল (ডিপফেক) ভিডিও/ছবি", "A deepfake of someone") },
  { id: "harassment", label: bi("কাউকে অনলাইনে হয়রানি করা হচ্ছে", "Someone is being harassed online") },
];

export function BystanderScreen() {
  const lang = useLang();
  const t = useT();
  const { ageBand } = useMemory();
  const [situation, setSituation] = useState<S["BystanderIn"]["situation"]>("leaked_photo");
  const [text, setText] = useState("");
  const [reply, setReply] = useState("");
  const [sources, setSources] = useState<S["SourceEvent"][]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const [danger, setDanger] = useState<Danger | null>(null);

  if (danger) return <CrisisScreen danger={danger} onClose={() => setDanger(null)} />;

  async function ask() {
    setBusy(true);
    setError(null);
    setReply("");
    setSources([]);
    let acc = "";
    let crisis: Danger | null = null;
    try {
      await postSSE<S["ChatEvent"]>("/api/bystander", { situation, ageBand, text: text.trim() || null } satisfies S["BystanderIn"], (ev) => {
        if (crisis) return;
        if (ev.type === "danger") crisis = ev;
        else if (ev.type === "token") setReply((acc += ev.text));
        else if (ev.type === "source") setSources((s) => [...s, ev]);
        else if (ev.type === "error") setError(new ApiRefusal(500, ev.message, ev.services));
      });
    } catch (e) {
      setError(e);
    } finally {
      if (crisis) {
        setReply("");
        setDanger(crisis);
      }
      setBusy(false);
    }
  }

  return (
    <Page title={bi("অন্য কারো জন্য সাহায্য", "Helping someone else")} intro={bi("আপনি যা দেখেছেন তা বলুন। কী করবেন আর কী করবেন না, তা জানাবো।", "Tell us what you saw. We'll say what to do, and what not to do.")}>
      <fieldset className="mt-4 space-y-2">
        <legend className="text-[15px] text-muted">{t(bi("কী ঘটছে", "What is happening"))}</legend>
        {SITUATIONS.map((s) => (
          <label key={s.id} className={`flex min-h-11 items-center gap-3 rounded-2xl border px-3 ${situation === s.id ? "border-teal bg-mint" : "border-line bg-white"}`}>
            <input type="radio" name="sit" className="size-5" checked={situation === s.id} onChange={() => setSituation(s.id)} />
            <span className="text-[16px]">{tx(s.label, lang)}</span>
          </label>
        ))}
      </fieldset>
      <label className="mt-3 block text-[15px] text-muted">
        {t(bi("আরও কিছু বলতে চাইলে (ঐচ্ছিক)", "Anything else (optional)"))}
        <textarea className={`${field} min-h-24`} value={text} onChange={(e) => setText(e.target.value)} autoComplete="off" />
      </label>
      <label className="mt-3 flex min-h-11 items-center gap-3 text-[15px] text-ink">
        <input type="checkbox" className="size-5" checked={ageBand === "under18"} onChange={(e) => setMemory({ ageBand: e.target.checked ? "under18" : "adult" })} />
        {t(bi("যার সাথে হচ্ছে তার বয়স ১৮-র কম", "The person it is happening to is under 18"))}
      </label>
      <button type="button" className={`${btn} mt-4`} disabled={busy} onClick={ask}>{t(bi("কী করব জানান", "Tell me what to do"))}</button>
      {busy && <Busy>{t(bi("উত্তর তৈরি হচ্ছে…", "Writing the answer…"))}</Busy>}
      {error ? <Refusal error={error} /> : null}
      {reply && (
        <div className={card} aria-live="polite">
          <p className="whitespace-pre-wrap text-[16px] leading-relaxed">{reply}</p>
          {sources.map((s, i) => (
            <p key={i} className="mt-2"><SourceLink url={s.source.url} label={`${tx(s.title, lang)} (${s.source.authority})`} checkedOn={s.checkedOn} /></p>
          ))}
        </div>
      )}
    </Page>
  );
}

/* ------------------------------------------------------------------ parent coach: /api/coach/scenarios + POST /api/coach (SSE) */

type Line = { who: "parent" | "teen"; text: string; mood?: string };

export function CoachScreen() {
  const lang = useLang();
  const t = useT();
  const [scenarios, setScenarios] = useState<S["CoachScenario"][] | null>(null);
  const [sc, setSc] = useState<S["CoachScenario"] | null>(null);
  const [turns, setTurns] = useState<string[]>([]);
  const [lines, setLines] = useState<Line[]>([]);
  const [feedback, setFeedback] = useState<S["CoachFeedbackEvent"] | null>(null);
  const [summary, setSummary] = useState<S["CoachSummaryEvent"] | null>(null);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const [danger, setDanger] = useState<Danger | null>(null);

  useEffect(() => {
    getJSON<S["CoachScenario"][]>("/api/coach/scenarios").then(setScenarios, setError);
  }, []);

  if (danger) return <CrisisScreen danger={danger} onClose={() => setDanger(null)} />;

  function start(s: S["CoachScenario"]) {
    setSc(s);
    setTurns([]);
    setLines([{ who: "teen", text: tx(s.opener, lang) }]);
    setFeedback(null);
    setSummary(null);
  }

  async function send(finish = false) {
    if (!sc) return;
    const msg = draft.trim();
    const next = msg ? [...turns, msg] : turns;
    if (!next.length) return;
    setBusy(true);
    setError(null);
    setDraft("");
    if (msg) setLines((l) => [...l, { who: "parent", text: msg }]);
    let crisis: Danger | null = null;
    try {
      await postSSE<S["CoachEvent"]>("/api/coach", { scenarioId: sc.id as S["CoachIn"]["scenarioId"], turns: next, finish } satisfies S["CoachIn"], (ev) => {
        if (crisis) return;
        if (ev.type === "danger") crisis = ev;
        else if (ev.type === "teen") setLines((l) => [...l, { who: "teen", text: tx(ev.text, lang), mood: ev.mood }]);
        else if (ev.type === "feedback") setFeedback(ev);
        else if (ev.type === "summary") setSummary(ev);
        else if (ev.type === "error") setError(new ApiRefusal(500, ev.message, ev.services));
      });
      if (!crisis) setTurns(next);
    } catch (e) {
      if (msg) {
        setLines((l) => l.slice(0, -1));
        setDraft(msg);
      }
      setError(e);
    } finally {
      if (crisis) {
        if (msg) setLines((l) => l.slice(0, -1));
        setDanger(crisis);
      }
      setBusy(false);
    }
  }

  return (
    <Page title={bi("বাবা-মায়ের জন্য অনুশীলন", "Practice for parents")} intro={bi("সন্তান যখন খারাপ কিছু বলে, প্রথম কথাগুলোই সবচেয়ে গুরুত্বপূর্ণ। এখানে নিরাপদে অনুশীলন করুন।", "When your child tells you something hard, your first words matter most. Practise here, safely.")}>
      {!sc && (
        <div className="mt-4 grid gap-2">
          {!scenarios && !error && <Busy>{t(bi("পরিস্থিতিগুলো আনছি…", "Loading situations…"))}</Busy>}
          {scenarios?.map((s) => (
            <button key={s.id} type="button" onClick={() => start(s)} className="min-h-14 rounded-2xl border border-line bg-white p-3 text-left">
              <span className="block text-[16px] font-semibold text-heading">{tx(s.title, lang)}</span>
              <span className="mt-1 block text-[14.5px] text-muted">{tx(s.setup, lang)}</span>
            </button>
          ))}
        </div>
      )}
      {sc && (
        <>
          <p className="mt-4 rounded-2xl bg-cream p-3 text-[15px] text-muted">{tx(sc.setup, lang)}</p>
          <div className="mt-3 space-y-2" aria-live="polite">
            {lines.map((l, i) => (
              <p key={i} className={l.who === "teen" ? "mr-8 rounded-2xl border border-line bg-white p-3 text-[16px]" : "ml-8 rounded-2xl bg-sage p-3 text-[16px]"}>{l.text}</p>
            ))}
          </div>
          {feedback && !summary && (
            <div className={card}>
              {feedback.helped.map((h, i) => <p key={`h${i}`} className="text-[15px] text-teal">✓ {tx(h, lang)}</p>)}
              {feedback.mightHurt.map((h, i) => <p key={`m${i}`} className="mt-1 text-[15px] text-heading">{tx(h, lang)}</p>)}
              {feedback.trySaying.map((h, i) => <p key={`s${i}`} className="mt-1 text-[15px] italic text-muted">“{tx(h, lang)}”</p>)}
            </div>
          )}
          {!summary && (
            <form className="mt-3 flex gap-2" onSubmit={(e) => { e.preventDefault(); void send(); }}>
              <label htmlFor="coach-msg" className="sr-only">{t(bi("আপনি কী বলবেন", "What would you say"))}</label>
              <input id="coach-msg" value={draft} onChange={(e) => setDraft(e.target.value)} autoComplete="off" className="min-h-11 min-w-0 flex-1 rounded-full border border-line bg-white px-4 text-[16px]" placeholder={t(bi("আপনি কী বলবেন…", "What would you say…"))} />
              <button type="submit" className={btn} disabled={busy || !draft.trim()}>{t(bi("বলুন", "Say"))}</button>
            </form>
          )}
          {!summary && turns.length > 0 && <button type="button" className={`${btnGhost} mt-2`} disabled={busy} onClick={() => send(true)}>{t(bi("শেষ করে সারসংক্ষেপ দেখুন", "Finish and see the summary"))}</button>}
          {busy && <Busy>{t(bi("আপনার সন্তান ভাবছে…", "Your child is thinking…"))}</Busy>}
          {summary && (
            <div className={card}>
              <h2 className="text-[18px] font-bold text-heading">{t(bi("কেমন হলো", "How it went"))}</h2>
              <ul className="mt-2 list-disc pl-5 text-[15px]">{summary.wentWell.map((w, i) => <li key={i}>{tx(w, lang)}</li>)}</ul>
              {summary.tryNext.length > 0 && <ul className="mt-2 list-disc pl-5 text-[15px] text-muted">{summary.tryNext.map((w, i) => <li key={i}>{tx(w, lang)}</li>)}</ul>}
              <p className="mt-3 text-[15.5px]">{tx(summary.beThere, lang)}</p>
              <h3 className="mt-3 text-[16px] font-semibold">{t(bi("নিরাপত্তা পরিকল্পনা", "Safety plan"))}</h3>
              <ul className="mt-1 list-disc pl-5 text-[15px]">{summary.safetyPlan.agreements.map((a, i) => <li key={i}>{tx(a, lang)}</li>)}</ul>
              <ol className="mt-2 list-decimal space-y-1 pl-5 text-[15px]">
                {summary.safetyPlan.steps.map((s, i) => <li key={i}>{tx(s.text, lang)} <SourceLink url={s.source?.url} label={s.source?.authority} checkedOn={s.checkedOn} /><ReviewBadge status={s.reviewStatus} /></li>)}
              </ol>
              <CallList services={summary.safetyPlan.contacts} />
              <button type="button" className={`${btnGhost} mt-3`} onClick={() => setSc(null)}>{t(bi("আরেকটি পরিস্থিতি", "Another situation"))}</button>
            </div>
          )}
        </>
      )}
      {error ? <Refusal error={error} /> : null}
    </Page>
  );
}

/* ------------------------------------------------------------------ device safety: GET /api/device-safety */

export function DeviceSafetyScreen() {
  const lang = useLang();
  const t = useT();
  const [platform, setPlatform] = useState<"android" | "ios">("android");
  const [concern, setConcern] = useState<"hacked" | "tracked">("hacked");
  const [out, setOut] = useState<S["DeviceSafetyOut"] | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);

  async function load() {
    setBusy(true);
    setError(null);
    try {
      setOut(await getJSON<S["DeviceSafetyOut"]>(`/api/device-safety?platform=${platform}&concern=${concern}`));
    } catch (e) {
      setError(e);
    } finally {
      setBusy(false);
    }
  }

  const pill = (on: boolean) => `min-h-11 flex-1 rounded-full border-2 px-3 text-[15px] font-semibold ${on ? "border-teal bg-teal text-white" : "border-line bg-white text-heading"}`;
  return (
    <Page title={bi("ফোনের নিরাপত্তা", "Phone safety")} intro={bi("ফোন হ্যাক বা ট্র্যাক হচ্ছে মনে হলে, ধাপে ধাপে কী দেখবেন।", "If you think your phone is hacked or tracked, what to check, step by step.")}>
      <div className="mt-4 flex gap-2">
        <button type="button" className={pill(platform === "android")} aria-pressed={platform === "android"} onClick={() => setPlatform("android")}>Android</button>
        <button type="button" className={pill(platform === "ios")} aria-pressed={platform === "ios"} onClick={() => setPlatform("ios")}>iPhone</button>
      </div>
      <div className="mt-2 flex gap-2">
        <button type="button" className={pill(concern === "hacked")} aria-pressed={concern === "hacked"} onClick={() => setConcern("hacked")}>{t(bi("হ্যাক হয়েছে", "Hacked"))}</button>
        <button type="button" className={pill(concern === "tracked")} aria-pressed={concern === "tracked"} onClick={() => setConcern("tracked")}>{t(bi("ট্র্যাক হচ্ছে", "Tracked"))}</button>
      </div>
      <button type="button" className={`${btn} mt-4`} disabled={busy} onClick={load}>{t(bi("ধাপগুলো দেখুন", "Show the steps"))}</button>
      {busy && <Busy>{t(bi("ধাপগুলো আনছি…", "Loading the steps…"))}</Busy>}
      {error ? <Refusal error={error} /> : null}
      {out && (
        <>
          <div className="mt-4 rounded-2xl border-2 border-sun bg-sun/20 p-4">
            <p className="text-[16px] font-semibold text-heading">{tx(out.safetyFirst.text, lang)}</p>
            <p className="mt-1"><SourceLink url={out.safetyFirst.source.url} label={out.safetyFirst.source.authority} checkedOn={out.safetyFirst.checkedOn} /></p>
          </div>
          <ol className="mt-3 space-y-2">
            {out.steps.map((s, i) => (
              <li key={s.id} className="rounded-2xl border border-line bg-white p-3 text-[15.5px]">
                {digits(i + 1, lang)}. {tx(s.text, lang)}
                <p className="mt-1"><SourceLink url={s.source.url} label={s.source.authority} checkedOn={s.checkedOn} /></p>
              </li>
            ))}
          </ol>
          <ReviewBadge status={out.reviewStatus} />
          <CallList services={out.contacts} />
        </>
      )}
    </Page>
  );
}

/* ------------------------------------------------------------------ case next step: POST /api/case/next */

const STATUSES: { id: S["CaseNextIn"]["status"]; label: S["Bi"] }[] = [
  { id: "not_started", label: bi("এখনো কিছু করিনি", "Not started yet") },
  { id: "evidence_saved", label: bi("প্রমাণ রেখেছি", "Saved the evidence") },
  { id: "reported_platform", label: bi("প্ল্যাটফর্মে রিপোর্ট করেছি", "Reported to the platform") },
  { id: "reported_police", label: bi("পুলিশে জানিয়েছি", "Told the police") },
  { id: "police_refused", label: bi("পুলিশ অভিযোগ নেয়নি", "The police refused") },
  { id: "case_filed", label: bi("মামলা হয়েছে", "A case is filed") },
];

export function CaseNextScreen() {
  const lang = useLang();
  const t = useT();
  const mem = useMemory();
  const [cards, setCards] = useState<S["Card"][]>([]);
  const [code, setCode] = useState<AbuseCode | "">(mem.abuseCode ?? "");
  const [status, setStatus] = useState<S["CaseNextIn"]["status"]>("not_started");
  const [days, setDays] = useState("1");
  const [out, setOut] = useState<S["CaseNextOut"] | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const [danger, setDanger] = useState<Danger | null>(null);

  useEffect(() => {
    getJSON<S["Card"][]>("/api/cards").then((c) => setCards([...c].sort((a, b) => a.order - b.order)), setError);
  }, []);

  if (danger) return <CrisisScreen danger={danger} onClose={() => setDanger(null)} />;

  async function ask() {
    if (!code) return;
    setBusy(true);
    setError(null);
    try {
      const res = await postJSON<S["CaseNextOut"]>("/api/case/next", { status, daysSince: Math.max(0, Number(days) || 0), abuseCode: code, ageBand: mem.ageBand } satisfies S["CaseNextIn"]);
      const d = dangerOf(res);
      if (d) return setDanger(d);
      setOut(res);
    } catch (e) {
      setError(e);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Page title={bi("পরের ধাপ কী", "What's my next step")} intro={bi("আপনি এখন কোথায় আছেন বলুন, পরের ধাপ জানাবো।", "Tell us where you are now, and we'll show the next step.")}>
      <label className="mt-4 block text-[15px] text-muted">
        {t(bi("কী ধরনের ঘটনা", "What kind of abuse"))}
        <select className={field} value={code} onChange={(e) => setCode(e.target.value as AbuseCode | "")}>
          <option value="">{t(bi("বেছে নিন", "Choose"))}</option>
          {cards.map((c) => <option key={c.code} value={c.code}>{tx(c.name, lang)}</option>)}
        </select>
      </label>
      <label className="mt-3 block text-[15px] text-muted">
        {t(bi("এখন পর্যন্ত যা করেছেন", "What you've done so far"))}
        <select className={field} value={status} onChange={(e) => setStatus(e.target.value as S["CaseNextIn"]["status"])}>
          {STATUSES.map((s) => <option key={s.id} value={s.id}>{tx(s.label, lang)}</option>)}
        </select>
      </label>
      <label className="mt-3 block text-[15px] text-muted">
        {t(bi("কত দিন আগে", "How many days ago"))}
        <input type="number" min={0} inputMode="numeric" className={field} value={days} onChange={(e) => setDays(e.target.value)} />
      </label>
      <button type="button" className={`${btn} mt-4`} disabled={busy || !code} onClick={ask}>{t(bi("পরের ধাপ দেখুন", "Show the next step"))}</button>
      {busy && <Busy>{t(bi("পরের ধাপ খুঁজছি…", "Finding the next step…"))}</Busy>}
      {error ? <Refusal error={error} /> : null}
      {out && (
        <div className={card}>
          <p className="text-[16.5px] leading-relaxed">{tx(out.nextStep, lang)}</p>
          {out.escalate && (
            <div className="mt-3 rounded-xl bg-cream p-3 text-[15px]">
              <p>{tx(out.escalate.reason, lang)}</p>
              {out.escalate.law && (
                <p className="mt-1">
                  <SourceLink url={out.escalate.law.source?.url ?? out.escalate.law.sourceUrl} label={`${out.escalate.law.name}${out.escalate.law.section ? ` ${out.escalate.law.section}` : ""}`} checkedOn={out.escalate.law.checkedOn} />
                  <ReviewBadge status={out.escalate.law.reviewStatus} />
                </p>
              )}
            </div>
          )}
          <CallList services={out.contacts} />
        </div>
      )}
    </Page>
  );
}
