"use client";

import { FileAudio, Mic, Send, Square, Trash2 } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Sheet } from "@/components/chat/Overlays";
import { ApiRefusal, dangerOf, endServerSession, getJSON, getSession, postForm, postJSON, postSSE, resetSession, type AbuseCode, type S } from "@/lib/api/client";
import { setMemory, useMemory, wipeMemory } from "@/lib/api/memory";
import { beginTurn, deleteChat, discardRecording, getChat, getEmptyChat, isCurrent, langOf, quickLabel, sessionFor, setChat, subscribeChat } from "@/lib/chat/conversation";
import { bi, btn, btnGhost, Busy, card, CrisisScreen, Refusal, ReviewBadge, SourceLink, tx, useLang, useT } from "./ui";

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

/** One horizontally scrolling row of chips (tool links, other help). */
const chipRow = "-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] [&>*]:shrink-0 [&>*]:whitespace-nowrap";

export const useChat = () => useSyncExternalStore(subscribeChat, getChat, getEmptyChat);

/**
 * Talk to Bondhu, story first. The same conversation shows on /assistant and in the floating panel
 * (`panel`): it lives in this tab's memory (lib/chat/conversation.ts) until Delete, quick exit or closing the tab.
 */
export function StoryHome({ panel = false }: { panel?: boolean }) {
  const lang = useLang();
  const t = useT();
  const { ageBand } = useMemory();
  const { text, fromVoice, voiceOk, msgs, quick, tools, busy, error, danger, reply, started, cardsOpen, notice, invite, lang: herLang } = useChat();
  const [rec, setRec] = useState<"idle" | "recording" | "sending">("idle");
  const [confirm, setConfirm] = useState(false);
  const [top, setTop] = useState(56);
  const recorder = useRef<MediaRecorder | null>(null);
  const logRef = useRef<HTMLDivElement>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const replyRef = useRef<HTMLInputElement>(null);
  const atBottom = useRef(true);

  // page: the chat bar sits right under the sticky site header, whatever its height
  useEffect(() => {
    if (panel) return;
    const h = document.querySelector("header");
    if (!h) return;
    const ro = new ResizeObserver(() => setTop(Math.round(h.getBoundingClientRect().height)));
    ro.observe(h);
    return () => ro.disconnect();
  }, [panel]);

  // follow new text only while she is already at the bottom; scrolling up to read stops the follow
  useEffect(() => {
    const el = panel ? logRef.current : null;
    const check = () => {
      atBottom.current = el
        ? el.scrollHeight - el.scrollTop - el.clientHeight < 80
        : window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 160;
    };
    const target: HTMLElement | Window = el ?? window;
    target.addEventListener("scroll", check, { passive: true });
    return () => target.removeEventListener("scroll", check);
  }, [panel]);
  useEffect(() => {
    if (started && atBottom.current) endRef.current?.scrollIntoView({ block: "end" });
  }, [msgs, quick, busy, started]);

  if (danger) {
    // in the panel, BondhuFab shows the crisis screen outside the sheet
    return panel ? null : <CrisisScreen danger={danger} onClose={() => setChat({ danger: null })} />;
  }

  async function sendAudio(blob: Blob, name: string) {
    setChat({ error: null });
    if (blob.size > MAX_AUDIO) {
      setChat({ error: new ApiRefusal(413, bi("রেকর্ডিং ১০ MB-র বেশি। ছোট করে আবার বলুন, অথবা লিখে জানান।", "The recording is over 10 MB. Try a shorter one, or type instead."), []) });
      return;
    }
    const { signal, epoch } = beginTurn();
    setRec("sending");
    setChat({ busy: t(bi("আপনার কথা লেখায় রূপান্তর হচ্ছে…", "Turning your voice into text…")) });
    try {
      const form = new FormData();
      form.append("audio", blob, name);
      form.append("ageBand", ageBand);
      const out = await postForm<S["VoiceOut"]>("/api/voice/transcribe", form, signal);
      if (!isCurrent(epoch)) return;
      const d = dangerOf(out);
      if (d) return setChat({ danger: d });
      // before the story: into the story box; during the chat: into the reply box. She reads, edits, then sends.
      if (getChat().started) {
        setChat({ reply: out.transcript });
        replyRef.current?.focus();
      } else setChat({ text: out.transcript, fromVoice: true });
    } catch (e) {
      if (!isCurrent(epoch)) return;
      setChat({ error: e, ...(e instanceof ApiRefusal && e.status === 503 ? { voiceOk: false } : {}) });
    } finally {
      setRec("idle");
      if (isCurrent(epoch)) setChat({ busy: null });
    }
  }

  async function toggleMic() {
    if (rec === "recording") return recorder.current?.stop();
    setChat({ error: null });
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const r = new MediaRecorder(stream);
      const chunks: Blob[] = [];
      r.ondataavailable = (e) => e.data.size && chunks.push(e.data);
      r.onstop = () => {
        stream.getTracks().forEach((tr) => tr.stop());
        if (recorder.current !== r) return; // Delete took it (discardRecording): never sent
        recorder.current = null;
        const type = r.mimeType || "audio/webm";
        const ext = type.includes("ogg") ? "ogg" : type.includes("mp4") ? "m4a" : "webm";
        void sendAudio(new Blob(chunks, { type }), `voice.${ext}`);
      };
      recorder.current = r;
      r.start();
      setRec("recording");
    } catch {
      setChat({ voiceOk: false, error: new ApiRefusal(0, bi("মাইক চালু করা গেল না। নিচের বক্সে লিখে জানাতে পারেন।", "The microphone could not start. You can type in the box instead."), []) });
    }
  }

  async function sendStory() {
    const words = text.trim();
    if (!words || busy) return;
    const { signal, epoch } = beginTurn();
    setChat({ error: null, notice: null, busy: t(bi("আপনার কথা পড়ছি…", "Reading what you wrote…")) });
    try {
      const sessionId = await sessionFor(epoch);
      if (sessionId === null) return; // Delete won while the session was coming: post nothing
      const out = await postJSON<S["StoryOut"]>("/api/story", {
        sessionId,
        who: "self",
        ageBand,
        ...(fromVoice ? { transcript: words } : { text: words }),
      } satisfies S["StoryIn"], signal);
      if (!isCurrent(epoch)) return;
      const d = dangerOf(out);
      if (d) return setChat({ danger: d });
      if (out.action === "invite") {
        // no story yet ("hi"): Bondhu invites it; no question, no buttons, the story box stays open and empty
        setChat({ invite: out.reflection ?? null, text: "", fromVoice: false });
        return document.getElementById("story")?.focus();
      }
      const code = out.label && out.label !== "unclear" ? (out.label as AbuseCode) : null;
      setMemory({ story: words, abuseCode: code });
      atBottom.current = true;
      setChat({
        started: true,
        invite: null,
        text: "",
        fromVoice: false,
        lang: langOf(words),
        msgs: [
          { from: "me", text: words },
          ...[out.reflection, out.validation, out.nextQuestion?.text].filter((x): x is string => !!x).map((x) => ({ from: "bondhu" as const, text: x })),
        ],
        quick: out.nextQuestion ? { question: out.nextQuestion.id, options: out.nextQuestion.options } : null,
        ...(out.action === "ask_or_show_cards" && !code ? { cardsOpen: true } : {}),
      });
    } catch (e) {
      if (!isCurrent(epoch)) return;
      if (e instanceof ApiRefusal && e.code === "session_unknown") resetSession();
      setChat({ error: e });
    } finally {
      if (isCurrent(epoch)) setChat({ busy: null });
    }
  }

  async function chat(message: string, quickReply?: S["QuickReplyIn"]) {
    if (getChat().busy) return;
    const { signal, epoch } = beginTurn();
    const live = () => isCurrent(epoch);
    atBottom.current = true;
    setChat((c) => ({
      error: null,
      quick: null,
      busy: t(bi("বন্ধু উত্তর লিখছে…", "Bondhu is writing…")),
      ...(quickReply ? {} : { lang: langOf(message) }),
      msgs: [...c.msgs, { from: "me", text: message }, { from: "bondhu", text: "" }],
    }));
    let said = "";
    let sources: S["SourceEvent"][] = [];
    const update = () => setChat((c) => ({ msgs: [...c.msgs.slice(0, -1), { from: "bondhu", text: said, sources }] }));
    let crisis: S["StoryDanger"] | null = null;
    try {
      const sessionId = await sessionFor(epoch);
      if (sessionId === null) return;
      await postSSE<S["ChatEvent"]>(
        "/api/chat",
        { sessionId, who: "self", age: ageBand, message, quickReply: quickReply ?? null } satisfies S["ChatIn"],
        (ev) => {
          if (crisis || !live()) return; // nothing else from this turn is shown
          switch (ev.type) {
            case "danger":
              crisis = ev;
              break;
            case "token":
              said += ev.text;
              update();
              break;
            case "quick_replies":
              setChat({ quick: { question: ev.question, options: ev.options } });
              break;
            case "source":
              sources = [...sources, ev];
              update();
              break;
            case "tool_call":
              if (ev.tool) setChat((c) => ({ tools: c.tools.includes(ev.tool!) ? c.tools : [...c.tools, ev.tool!] }));
              break;
            case "error":
              setChat({ error: new ApiRefusal(500, ev.message, ev.services) });
              break;
            case "done":
              break;
          }
        },
        signal,
      );
    } catch (e) {
      if (live() && (e as Error).name !== "AbortError") {
        if (e instanceof ApiRefusal && e.code === "session_unknown") resetSession();
        setChat({ error: e });
      }
    } finally {
      if (live()) {
        if (crisis) setChat((c) => ({ msgs: c.msgs.slice(0, -2), danger: crisis, busy: null }));
        else setChat((c) => ({ busy: null, msgs: !said && c.msgs.at(-1)?.from === "bondhu" && !c.msgs.at(-1)?.text ? c.msgs.slice(0, -1) : c.msgs }));
      }
    }
  }

  async function confirmDelete() {
    setConfirm(false);
    // Delete wins every race: the recording is thrown away (never transcribed); deleteChat aborts any request
    // and bumps the epoch so a turn still waiting for its session posts nothing.
    discardRecording(recorder.current);
    recorder.current = null;
    setRec("idle");
    await deleteChat(() => {
      const gone = endServerSession(); // reads the session id first
      wipeMemory(); // story, type and evidence held for the other screens
      return gone;
    });
    getSession().catch(() => {}); // a fresh session for the next story
  }

  const H = panel ? "h3" : "h1";
  const micButtons = (compact: boolean) =>
    voiceOk && (
      <>
        <button
          type="button"
          className={compact ? "grid size-11 shrink-0 place-items-center rounded-full border border-line bg-white text-heading disabled:opacity-50" : btnGhost}
          onClick={toggleMic}
          disabled={rec === "sending"}
          aria-pressed={rec === "recording"}
          aria-label={compact ? (rec === "recording" ? t(bi("রেকর্ডিং থামান", "Stop recording")) : t(bi("বলে জানান", "Speak instead"))) : undefined}
        >
          {rec === "recording" ? <Square className="size-4 text-danger" aria-hidden="true" /> : <Mic className="size-4" aria-hidden="true" />}
          {!compact && (rec === "recording" ? t(bi("থামান", "Stop")) : t(bi("বলে জানান", "Speak instead")))}
        </button>
        <label
          className={compact ? "grid size-11 shrink-0 cursor-pointer place-items-center rounded-full border border-line bg-white text-heading focus-within:outline-2 focus-within:outline-teal" : `${btnGhost} cursor-pointer focus-within:outline-2 focus-within:outline-teal`}
          aria-label={compact ? t(bi("ভয়েস নোট দিন", "Use a voice note")) : undefined}
        >
          <FileAudio className="size-4" aria-hidden="true" />
          {!compact && t(bi("ভয়েস নোট দিন", "Use a voice note"))}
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
    );

  const bar = (
    <div
      className={panel ? "flex items-center gap-2 border-b border-line bg-white px-4 py-2" : "sticky z-30 -mx-4 flex items-center gap-2 border-b border-line bg-cream/95 px-4 py-2 backdrop-blur"}
      style={panel ? undefined : { top }}
    >
      <p className="min-w-0 flex-1 text-[13px] leading-snug text-muted">
        {t(bi("কথোপকথন শুধু এই ট্যাবে থাকে; ট্যাব বন্ধ করলে মুছে যায়", "The conversation stays only in this tab; closing the tab deletes it"))}
      </p>
      <button
        type="button"
        onClick={() => setConfirm(true)}
        aria-label={t(bi("চ্যাট মুছুন: এই কথোপকথন মুছে ফেলুন", "Delete chat: erase this conversation"))}
        className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full border border-danger/30 bg-white px-3.5 text-[14px] font-semibold text-danger"
      >
        <Trash2 className="size-4" aria-hidden="true" />
        {t(bi("চ্যাট মুছুন", "Delete chat"))}
      </button>
    </div>
  );

  const body = (
    <>
      {notice && (
        <p role="status" className="mt-4 rounded-2xl border border-teal/25 bg-sage p-3 text-[15px] leading-relaxed text-heading">
          {notice === "deleted"
            ? t(bi("কথোপকথন মুছে ফেলা হয়েছে।", "The conversation was deleted."))
            : t(bi("কথোপকথন মুছে ফেলা হয়েছে। সার্ভারে পৌঁছানো যায়নি; সেখানে থাকা অংশটি শেষ বার্তার ৩০ মিনিট পর নিজে থেকেই মুছে যাবে।", "The conversation was deleted here. We couldn't reach the server; the copy there deletes itself 30 minutes after the last message."))}
        </p>
      )}

      {!started && (
        <div className="mt-4">
          <H className="text-[clamp(1.5rem,5.5vw,2.2rem)] font-bold leading-[1.3] text-heading">
            <label htmlFor="story">{t(bi("কী হয়েছে, নিজের ভাষায় বলুন", "Tell us what happened, in your own words"))}</label>
          </H>
          <p className="mt-2 text-[16px] leading-relaxed text-muted">
            {t(bi("বাংলা, Banglish বা ইংরেজি — যেভাবে সুবিধা। আপনার লেখা কোথাও জমা থাকে না।", "Bangla, Banglish or English, whatever is easiest. Nothing you write is kept."))}
          </p>
          {invite && (
            <p role="status" className="mt-4 mr-4 rounded-2xl rounded-bl-md border border-line bg-white p-3 text-[16px] leading-relaxed text-ink">
              {invite}
            </p>
          )}
          <textarea
            id="story"
            value={text}
            onChange={(e) => setChat({ text: e.target.value })}
            rows={panel ? 4 : 6}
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
            {micButtons(false)}
          </div>
          {voiceOk && <p className="mt-2 text-[13.5px] text-muted">{t(bi("রেকর্ডিং শুধু লেখায় রূপান্তরের জন্য পাঠানো হয়, রাখা হয় না।", "A recording is only sent to be turned into text. It is not kept."))}</p>}
          <button type="button" onClick={() => setChat((c) => ({ cardsOpen: !c.cardsOpen }))} aria-expanded={cardsOpen} className="mt-5 min-h-11 text-[15px] font-semibold text-teal underline underline-offset-4">
            {t(bi("লিখতে না চাইলে, ধরন বেছে নিন", "Choose the type instead"))}
          </button>
        </div>
      )}

      {started && (
        <div aria-live="polite" className="mt-4 space-y-3">
          {msgs.map((m, i) => (
            <div
              key={i}
              className={`[overflow-wrap:anywhere] ${m.from === "me" ? "ml-8 rounded-2xl rounded-br-md bg-sage p-3 text-[16px] text-ink" : "mr-4 min-h-12 rounded-2xl rounded-bl-md border border-line bg-white p-3 text-[16px] leading-relaxed text-ink"}`}
            >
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
              {quick.options.map((o) => {
                const label = quickLabel(quick.question, o, herLang);
                return (
                  <button key={o.id} type="button" className={`${btnGhost} h-auto whitespace-normal py-2 text-left`} disabled={!!busy} onClick={() => chat(label, { question: quick.question, option: o.id })}>
                    {label}
                  </button>
                );
              })}
            </div>
          )}
          {tools.some((x) => TOOL_LINK[x]) && (
            <div className={chipRow}>
              {tools.filter((x) => TOOL_LINK[x]).map((x) => (
                <Link key={x} href={TOOL_LINK[x].href} className={x === "casefile" ? btn : btnGhost}>
                  {t(TOOL_LINK[x].label)}
                </Link>
              ))}
            </div>
          )}
        </div>
      )}

      {busy && <Busy>{busy}</Busy>}
      {error ? <Refusal error={error} /> : null}
      {cardsOpen && <CardsFallback />}
      <nav aria-label={t(bi("অন্য সাহায্য", "Other help"))} className={`mt-6 ${chipRow}`}>
        {MORE.map((m) => (
          <Link key={m.href} href={m.href} className={btnGhost}>{t(m.label)}</Link>
        ))}
      </nav>
      <div ref={endRef} />
    </>
  );

  const form = started && (
    <form
      className={panel ? "flex items-center gap-2 border-t border-line bg-white px-3 py-2" : "sticky bottom-0 z-20 -mx-4 mt-3 flex items-center gap-2 border-t border-line bg-cream/95 px-3 pt-2 backdrop-blur"}
      style={panel ? undefined : { paddingBottom: "max(0.5rem, env(safe-area-inset-bottom))" }}
      onSubmit={(e) => {
        e.preventDefault();
        const m = reply.trim();
        if (m && !busy) {
          setChat({ reply: "" });
          void chat(m);
        }
      }}
    >
      {micButtons(true)}
      <label htmlFor="reply" className="sr-only">{t(bi("উত্তর লিখুন", "Type a reply"))}</label>
      <input
        ref={replyRef}
        id="reply"
        value={reply}
        onChange={(e) => setChat({ reply: e.target.value })}
        autoComplete="off"
        className="min-h-11 min-w-0 flex-1 rounded-full border border-line bg-white px-4 text-[16px]"
        placeholder={t(bi("উত্তর লিখুন…", "Type a reply…"))}
      />
      <button type="submit" className={`${btn} shrink-0 px-4`} disabled={!reply.trim() || !!busy} aria-label={t(bi("পাঠান", "Send"))}>
        <Send className="size-4" aria-hidden="true" />
      </button>
    </form>
  );

  const confirmSheet = (
    <Sheet open={confirm} onClose={() => setConfirm(false)} title={t(bi("চ্যাট মুছুন", "Delete chat"))} side="center">
      <p className="text-[17px] leading-relaxed text-ink">{t(bi("এই কথোপকথন মুছে ফেলবেন? এটি আর ফেরত আনা যাবে না।", "Delete this conversation? It can't be brought back."))}</p>
      <div className="mt-5 flex flex-wrap gap-3">
        <button type="button" onClick={confirmDelete} className="inline-flex min-h-12 items-center gap-2 rounded-full bg-danger px-5 text-[16px] font-bold text-white">
          <Trash2 className="size-4" aria-hidden="true" />
          {t(bi("মুছে ফেলুন", "Delete"))}
        </button>
        <button type="button" data-autofocus onClick={() => setConfirm(false)} className={btnGhost}>
          {t(bi("থাক", "Keep it"))}
        </button>
      </div>
    </Sheet>
  );

  if (panel) {
    return (
      <div className="flex h-[78dvh] min-h-0 flex-col sm:h-full">
        {bar}
        <div ref={logRef} className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-4" data-lenis-prevent>
          {body}
        </div>
        {form}
        {confirmSheet}
      </div>
    );
  }
  return (
    <section className="mx-auto flex w-full max-w-2xl flex-col px-4 pb-6 sm:pb-10">
      {bar}
      {body}
      {form}
      {confirmSheet}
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
            <button key={c.code} type="button" disabled={busy} onClick={() => choose(c.code)} className="min-h-14 rounded-2xl border border-line bg-white px-3 py-2 text-left text-[15px] font-semibold text-heading [overflow-wrap:anywhere]">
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
