"use client";

import { FileAudio, Mic, Send, Square } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ApiRefusal, dangerOf, getJSON, getSession, postForm, postJSON, postSSE, resetSession, type AbuseCode, type Danger, type S } from "@/lib/api/client";
import { setMemory, useMemory } from "@/lib/api/memory";
import { bi, btn, btnGhost, Busy, card, CrisisScreen, Refusal, ReviewBadge, SourceLink, tx, useLang, useT } from "./ui";

type Msg = { from: "me" | "bondhu"; text: string; sources?: S["SourceEvent"][] };
type Quick = { question: S["QuickReplyIn"]["question"]; options: S["QuickOption"][] };

const MAX_AUDIO = 10 * 1024 * 1024;
const TOOL_LINK: Record<string, { href: string; label: S["Bi"] }> = {
  casefile: { href: "/case", label: bi("কেস ফাইল তৈরি করুন", "Build your case file") },
  complaint: { href: "/case", label: bi("অভিযোগের খসড়া দেখুন", "See the complaint drafts") },
  evidence: { href: "/evidence", label: bi("প্রমাণের তালিকা করুন", "Make your evidence log") },
  takedown: { href: "/takedown", label: bi("কনটেন্ট সরানোর উপায়", "How to get it taken down") },
  help: { href: "/emergency", label: bi("সাহায্যের নম্বর", "Help numbers") },
  library: { href: "/legal", label: bi("আইন ও অধিকার", "Law and rights") },
  family: { href: "/coach", label: bi("পরিবারের জন্য অনুশীলন", "Practice for parents") },
};

const MORE: { href: string; label: S["Bi"] }[] = [
  { href: "/selfcheck", label: bi("নিজেকে যাচাই", "Self-check") },
  { href: "/evidence", label: bi("প্রমাণের তালিকা", "Evidence log") },
  { href: "/case", label: bi("কেস ফাইল", "Case file") },
  { href: "/next-step", label: bi("পরের ধাপ", "Next step") },
  { href: "/bystander", label: bi("অন্য কারো জন্য", "For someone else") },
  { href: "/coach", label: bi("বাবা-মায়ের অনুশীলন", "Parent practice") },
  { href: "/device-safety", label: bi("ফোনের নিরাপত্তা", "Phone safety") },
  { href: "/legal", label: bi("আইন ও অধিকার", "Law and rights") },
];

export function StoryHome() {
  const lang = useLang();
  const t = useT();
  const { ageBand } = useMemory();
  const [text, setText] = useState("");
  const [fromVoice, setFromVoice] = useState(false);
  const [voiceOk, setVoiceOk] = useState(true);
  const [rec, setRec] = useState<"idle" | "recording" | "sending">("idle");
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [quick, setQuick] = useState<Quick | null>(null);
  const [tools, setTools] = useState<string[]>([]);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [danger, setDanger] = useState<Danger | null>(null);
  const [reply, setReply] = useState("");
  const [started, setStarted] = useState(false);
  const [cardsOpen, setCardsOpen] = useState(false);
  const recorder = useRef<MediaRecorder | null>(null);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "nearest" });
  }, [msgs, quick]);

  if (danger) return <CrisisScreen danger={danger} onClose={() => setDanger(null)} />;

  async function sendAudio(blob: Blob, name: string) {
    setError(null);
    if (blob.size > MAX_AUDIO) {
      setError(new ApiRefusal(413, bi("রেকর্ডিং ১০ MB-র বেশি। ছোট করে আবার বলুন, অথবা লিখে জানান।", "The recording is over 10 MB. Try a shorter one, or type instead."), []));
      return;
    }
    setRec("sending");
    setBusy(t(bi("আপনার কথা লেখায় রূপান্তর হচ্ছে…", "Turning your voice into text…")));
    try {
      const form = new FormData();
      form.append("audio", blob, name);
      form.append("ageBand", ageBand);
      const out = await postForm<S["VoiceOut"]>("/api/voice/transcribe", form);
      const d = dangerOf(out);
      if (d) return setDanger(d);
      setText(out.transcript);
      setFromVoice(true);
    } catch (e) {
      if (e instanceof ApiRefusal && e.status === 503) setVoiceOk(false);
      setError(e);
    } finally {
      setRec("idle");
      setBusy(null);
    }
  }

  async function toggleMic() {
    if (rec === "recording") return recorder.current?.stop();
    setError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const r = new MediaRecorder(stream);
      const chunks: Blob[] = [];
      r.ondataavailable = (e) => e.data.size && chunks.push(e.data);
      r.onstop = () => {
        stream.getTracks().forEach((tr) => tr.stop());
        const type = r.mimeType || "audio/webm";
        const ext = type.includes("ogg") ? "ogg" : type.includes("mp4") ? "m4a" : "webm";
        void sendAudio(new Blob(chunks, { type }), `voice.${ext}`);
      };
      recorder.current = r;
      r.start();
      setRec("recording");
    } catch {
      setVoiceOk(false);
      setError(new ApiRefusal(0, bi("মাইক চালু করা গেল না। নিচের বক্সে লিখে জানাতে পারেন।", "The microphone could not start. You can type in the box instead."), []));
    }
  }

  async function sendStory() {
    const words = text.trim();
    if (!words || busy) return;
    setError(null);
    setBusy(t(bi("আপনার কথা পড়ছি…", "Reading what you wrote…")));
    try {
      const sessionId = await getSession();
      const out = await postJSON<S["StoryOut"]>("/api/story", {
        sessionId,
        who: "self",
        ageBand,
        ...(fromVoice ? { transcript: words } : { text: words }),
      } satisfies S["StoryIn"]);
      const d = dangerOf(out);
      if (d) return setDanger(d);
      const code = out.label && out.label !== "unclear" ? (out.label as AbuseCode) : null;
      setMemory({ story: words, abuseCode: code });
      setStarted(true);
      setMsgs([
        { from: "me", text: words },
        ...[out.reflection, out.validation, out.nextQuestion?.text].filter((x): x is string => !!x).map((x) => ({ from: "bondhu" as const, text: x })),
      ]);
      setQuick(out.nextQuestion ? { question: out.nextQuestion.id, options: out.nextQuestion.options } : null);
      if (out.action === "ask_or_show_cards" && !code) setCardsOpen(true);
    } catch (e) {
      if (e instanceof ApiRefusal && e.code === "session_unknown") resetSession();
      setError(e);
    } finally {
      setBusy(null);
    }
  }

  async function chat(message: string, quickReply?: S["QuickReplyIn"]) {
    if (busy) return;
    setError(null);
    setQuick(null);
    setBusy(t(bi("বন্ধু উত্তর লিখছে…", "Bondhu is writing…")));
    let said = "";
    let sources: S["SourceEvent"][] = [];
    setMsgs((m) => [...m, { from: "me", text: message }, { from: "bondhu", text: "" }]);
    const update = () => setMsgs((m) => [...m.slice(0, -1), { from: "bondhu", text: said, sources }]);
    let crisis: Danger | null = null;
    try {
      const sessionId = await getSession();
      await postSSE<S["ChatEvent"]>("/api/chat", { sessionId, who: "self", age: ageBand, message, quickReply: quickReply ?? null } satisfies S["ChatIn"], (ev) => {
        if (crisis) return; // nothing else from this turn is shown
        switch (ev.type) {
          case "danger":
            crisis = ev;
            break;
          case "token":
            said += ev.text;
            update();
            break;
          case "quick_replies":
            setQuick({ question: ev.question, options: ev.options });
            break;
          case "source":
            sources = [...sources, ev];
            update();
            break;
          case "tool_call":
            if (ev.tool) setTools((x) => (x.includes(ev.tool!) ? x : [...x, ev.tool!]));
            break;
          case "error":
            setError(new ApiRefusal(500, ev.message, ev.services));
            break;
          case "done":
            break;
        }
      });
    } catch (e) {
      if (e instanceof ApiRefusal && e.code === "session_unknown") resetSession();
      setError(e);
    } finally {
      if (crisis) {
        setMsgs((m) => m.slice(0, -2));
        setDanger(crisis);
      } else if (!said) setMsgs((m) => (m.at(-1)?.from === "bondhu" && !m.at(-1)?.text ? m.slice(0, -1) : m));
      setBusy(null);
    }
  }

  return (
    <section className="mx-auto w-full max-w-2xl px-4 py-6 sm:py-10">
      {!started && (
        <>
          <h1 className="text-[clamp(1.5rem,5.5vw,2.2rem)] font-bold leading-tight text-heading">
            <label htmlFor="story">{t(bi("কী হয়েছে, নিজের ভাষায় বলুন", "Tell us what happened, in your own words"))}</label>
          </h1>
          <p className="mt-2 text-[16px] leading-relaxed text-muted">
            {t(bi("বাংলা, Banglish বা ইংরেজি — যেভাবে সুবিধা। আপনার লেখা কোথাও জমা থাকে না।", "Bangla, Banglish or English, whatever is easiest. Nothing you write is kept."))}
          </p>
          <textarea
            id="story"
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={6}
            maxLength={4000}
            autoComplete="off"
            spellCheck={false}
            className="mt-4 block w-full rounded-2xl border-2 border-line bg-white p-4 text-[17px] leading-relaxed text-ink focus:border-teal"
            placeholder={t(bi("যেমন: কেউ আমার ছবি নিয়ে হুমকি দিচ্ছে…", "For example: someone is threatening me with my photo…"))}
          />
          {fromVoice && <p className="mt-1 text-[14px] text-muted">{t(bi("আপনার কথা লেখা হয়েছে। পড়ে দেখুন, দরকার হলে ঠিক করুন।", "Your words are written above. Read them and fix anything if needed."))}</p>}
          <label className="mt-3 flex min-h-11 items-center gap-3 text-[15px] text-ink">
            <input type="checkbox" className="size-5" checked={ageBand === "under18"} onChange={(e) => setMemory({ ageBand: e.target.checked ? "under18" : "adult" })} />
            {t(bi("আমার বয়স ১৮-র কম", "I am under 18"))}
          </label>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <button type="button" className={btn} onClick={sendStory} disabled={!text.trim() || !!busy}>
              <Send className="size-4" aria-hidden="true" />
              {t(bi("পাঠান", "Send"))}
            </button>
            {voiceOk && (
              <>
                <button type="button" className={btnGhost} onClick={toggleMic} disabled={rec === "sending"} aria-pressed={rec === "recording"}>
                  {rec === "recording" ? <Square className="size-4 text-danger" aria-hidden="true" /> : <Mic className="size-4" aria-hidden="true" />}
                  {rec === "recording" ? t(bi("থামান", "Stop")) : t(bi("বলে জানান", "Speak instead"))}
                </button>
                <label className={`${btnGhost} cursor-pointer`}>
                  <FileAudio className="size-4" aria-hidden="true" />
                  {t(bi("ভয়েস নোট দিন", "Use a voice note"))}
                  <input
                    type="file"
                    accept="audio/*"
                    className="sr-only"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      e.target.value = "";
                      if (f) void sendAudio(f, f.name);
                    }}
                  />
                </label>
              </>
            )}
          </div>
          {voiceOk && <p className="mt-2 text-[13.5px] text-muted">{t(bi("রেকর্ডিং শুধু লেখায় রূপান্তরের জন্য পাঠানো হয়, রাখা হয় না।", "A recording is only sent to be turned into text. It is not kept."))}</p>}
          <button type="button" onClick={() => setCardsOpen((o) => !o)} className="mt-5 min-h-11 text-[15px] font-semibold text-teal underline underline-offset-4">
            {t(bi("লিখতে না চাইলে, ধরন বেছে নিন", "Choose the type instead"))}
          </button>
        </>
      )}

      {started && (
        <div aria-live="polite" className="space-y-3">
          {msgs.map((m, i) => (
            <div key={i} className={m.from === "me" ? "ml-10 rounded-2xl rounded-br-md bg-sage p-3 text-[16px] text-ink" : "mr-6 rounded-2xl rounded-bl-md border border-line bg-white p-3 text-[16px] leading-relaxed text-ink"}>
              <p className="whitespace-pre-wrap">{m.text}</p>
              {m.sources?.map((s, j) => (
                <p key={j} className="mt-2">
                  <SourceLink url={s.source.url} label={`${tx(s.title, lang)} (${s.source.authority})`} checkedOn={s.checkedOn} />
                </p>
              ))}
            </div>
          ))}
          {quick && (
            <div className="flex flex-wrap gap-2">
              {quick.options.map((o) => (
                <button key={o.id} type="button" className={btnGhost} disabled={!!busy} onClick={() => chat(tx(o.label, lang), { question: quick.question, option: o.id })}>
                  {tx(o.label, lang)}
                </button>
              ))}
            </div>
          )}
          {tools.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {tools.filter((x) => TOOL_LINK[x]).map((x) => (
                <Link key={x} href={TOOL_LINK[x].href} className={x === "casefile" ? btn : btnGhost}>
                  {t(TOOL_LINK[x].label)}
                </Link>
              ))}
            </div>
          )}
          <form
            className="flex gap-2 pt-2"
            onSubmit={(e) => {
              e.preventDefault();
              const m = reply.trim();
              if (m && !busy) {
                setReply("");
                void chat(m);
              }
            }}
          >
            <label htmlFor="reply" className="sr-only">{t(bi("উত্তর লিখুন", "Type a reply"))}</label>
            <input id="reply" value={reply} onChange={(e) => setReply(e.target.value)} autoComplete="off" className="min-h-11 min-w-0 flex-1 rounded-full border border-line bg-white px-4 text-[16px]" placeholder={t(bi("উত্তর লিখুন…", "Type a reply…"))} />
            <button type="submit" className={btn} disabled={!reply.trim() || !!busy} aria-label={t(bi("পাঠান", "Send"))}>
              <Send className="size-4" aria-hidden="true" />
            </button>
          </form>
          <div ref={endRef} />
        </div>
      )}

      {busy && <Busy>{busy}</Busy>}
      {error ? <Refusal error={error} /> : null}
      {cardsOpen && <CardsFallback />}
      <nav aria-label={t(bi("অন্য সাহায্য", "Other help"))} className="mt-8 flex flex-wrap gap-2">
        {MORE.map((m) => (
          <Link key={m.href} href={m.href} className={btnGhost}>{t(m.label)}</Link>
        ))}
      </nav>
    </section>
  );
}

/** The old 8 cards, for people who'd rather not type: GET /api/cards, then the plan for the chosen type. */
function CardsFallback() {
  const lang = useLang();
  const t = useT();
  const { ageBand } = useMemory();
  const [cards, setCards] = useState<S["Card"][] | null>(null);
  const [plan, setPlan] = useState<S["PlanOut"] | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);

  useEffect(() => {
    getJSON<S["Card"][]>("/api/cards").then((c) => setCards([...c].sort((a, b) => a.order - b.order)), setError);
  }, []);

  async function choose(code: AbuseCode) {
    setBusy(true);
    setError(null);
    try {
      setMemory({ abuseCode: code });
      setPlan(await postJSON<S["PlanOut"]>("/api/plan", { abuseCode: code, who: "self", age: ageBand } satisfies S["PlanIn"]));
    } catch (e) {
      setError(e);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mt-6">
      {!cards && !error && <Busy>{t(bi("ধরনগুলো আনছি…", "Loading the types…"))}</Busy>}
      {cards && (
        <div className="grid grid-cols-2 gap-2">
          {cards.map((c) => (
            <button key={c.code} type="button" disabled={busy} onClick={() => choose(c.code)} className="min-h-14 rounded-2xl border border-line bg-white px-3 py-2 text-left text-[15px] font-semibold text-heading">
              {tx(c.name, lang)}
            </button>
          ))}
        </div>
      )}
      {busy && <Busy>{t(bi("আপনার জন্য পরিকল্পনা তৈরি হচ্ছে…", "Making your plan…"))}</Busy>}
      {error ? <Refusal error={error} /> : null}
      {plan && (
        <div className={card}>
          <h2 className="text-[18px] font-bold text-heading">{t(bi("এখন যা করতে পারেন", "What you can do now"))}</h2>
          <ol className="mt-2 list-decimal space-y-2 pl-5 text-[16px] leading-relaxed">
            {plan.steps.map((s) => (
              <li key={s.id}>
                {tx(s.text, lang)} <SourceLink url={s.source?.url} label={s.source?.authority} checkedOn={s.checkedOn} />
                <ReviewBadge status={s.reviewStatus} />
              </li>
            ))}
          </ol>
          <Link href="/case" className={`${btn} mt-4`}>
            {t(bi("কেস ফাইল তৈরি করুন", "Build your case file"))}
          </Link>
        </div>
      )}
    </div>
  );
}
