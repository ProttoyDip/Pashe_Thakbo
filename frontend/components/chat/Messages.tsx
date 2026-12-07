"use client";

import { ArrowDown, Check, ClipboardList, Copy, Sparkles } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { tx, useLang } from "@/components/resources/shared";
import { useReducedMotionSafe } from "@/hooks/useReducedMotionSafe";
import type { ChatMessage, Mood } from "@/lib/chat/types";
import { ui } from "@/lib/chat/ui";
import { BondhuFace, ThinkingDots } from "./BondhuFace";
import { ResourceMini, useChatData } from "./data";

const time = (at: number, lang: "bn" | "en") => new Date(at).toLocaleTimeString(lang === "bn" ? "bn-BD" : "en-GB", { hour: "numeric", minute: "2-digit" });

function CopyButton({ text }: { text: string }) {
  const lang = useLang();
  const [ok, setOk] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setOk(true);
          setTimeout(() => setOk(false), 1500);
        } catch {
          /* clipboard blocked — nothing to do */
        }
      }}
      className="-m-1 grid size-11 shrink-0 place-items-center rounded-full text-muted opacity-70 transition hover:bg-sage hover:text-teal hover:opacity-100 focus-visible:opacity-100"
      aria-label={tx(ok ? ui.copied : ui.copy, lang)}
      title={tx(ok ? ui.copied : ui.copy, lang)}
    >
      {ok ? <Check className="size-3.5" aria-hidden="true" /> : <Copy className="size-3.5" aria-hidden="true" />}
    </button>
  );
}

type Props = {
  messages: ChatMessage[];
  mood: Mood;
  thinking: boolean;
  warm: boolean;
  /** Extra content after the last message (classifier card, quick replies…). */
  footer?: ReactNode;
  renderCard: (m: ChatMessage) => ReactNode;
  welcome: ReactNode;
};

/**
 * Conversation log. Auto-scrolls only when the reader is already near the bottom; otherwise a
 * "new message" pill appears — the visitor stays in control of scrolling.
 */
export function MessageList({ messages, mood, thinking, warm, footer, renderCard, welcome }: Props) {
  const lang = useLang();
  const reduce = useReducedMotionSafe();
  const { byId } = useChatData();
  const box = useRef<HTMLDivElement>(null);
  const atBottom = useRef(true);
  const [unseen, setUnseen] = useState(false);
  const [far, setFar] = useState(false);
  const count = useRef(messages.length);

  const onScroll = () => {
    const el = box.current;
    if (!el) return;
    const gap = el.scrollHeight - el.scrollTop - el.clientHeight;
    atBottom.current = gap < 80;
    setFar(gap > 240);
    if (atBottom.current) setUnseen(false);
  };
  const toBottom = (smooth = true) => box.current?.scrollTo({ top: box.current.scrollHeight, behavior: smooth && !reduce ? "smooth" : "auto" });

  useLayoutEffect(() => {
    const grew = messages.length > count.current;
    count.current = messages.length;
    // first render: stay at the top so the welcome is seen; afterwards follow new messages
    if (!grew) return;
    if (atBottom.current) toBottom(true);
    else setUnseen(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [messages.length]);
  // keep the latest content visible while the footer (cards, replies) changes size
  const started = messages.length > 3;
  useEffect(() => {
    if (started && atBottom.current) toBottom(false);
  });

  return (
    <div className="relative min-h-0 flex-1">
      <div
        ref={box}
        onScroll={onScroll}
        data-lenis-prevent
        className="h-full overflow-y-auto overscroll-contain px-3 pb-4 pt-3 sm:px-5"
        role="log"
        aria-live="polite"
        aria-relevant="additions"
        aria-label={lang === "bn" ? "কথোপকথন" : "Conversation"}
      >
        {welcome}
        <ol className="mx-auto max-w-[720px] space-y-3">
          {messages.map((m, i) => {
            const prev = messages[i - 1];
            const showTime = !prev || m.at - prev.at > 10 * 60 * 1000;
            const text = typeof m.text === "string" ? m.text : tx(m.text, lang);
            const mine = m.from === "user";
            const res = (m.resIds ?? []).map(byId).filter((r): r is NonNullable<typeof r> => !!r);
            return (
              <motion.li
                key={m.id}
                initial={reduce ? false : { opacity: 0, y: 10, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                className={`group flex gap-2 ${mine ? "justify-end" : "justify-start"}`}
              >
                {!mine && <BondhuFace size={32} mood={i === messages.length - 1 ? mood : "idle"} warm={warm} className="mt-0.5" />}
                <div className={`flex max-w-[86%] flex-col ${mine ? "items-end" : "items-start"} sm:max-w-[78%]`}>
                  {showTime && m.at > 0 && <span className="mb-1 px-1 text-[11px] text-muted">{time(m.at, lang)}</span>}
                  <div className={`flex items-end gap-1 ${mine ? "flex-row-reverse" : ""}`}>
                    <p
                      className={`whitespace-pre-wrap break-words rounded-3xl px-4 py-2.5 text-[15.5px] leading-[1.75] ${
                        mine ? "rounded-br-lg bg-teal text-white shadow-soft" : "rounded-bl-lg border border-line bg-white text-ink shadow-soft"
                      }`}
                    >
                      <span className="sr-only">{mine ? tx(ui.you, lang) : lang === "bn" ? "বন্ধু" : "Bondhu"}: </span>
                      {text}
                    </p>
                    <CopyButton text={text} />
                  </div>
                  {m.note && (
                    <p className="mt-1.5 flex items-center gap-1.5 rounded-2xl bg-mint px-3 py-1.5 text-[13px] font-semibold text-teal-dark">
                      <ClipboardList className="size-4" aria-hidden="true" />
                      {tx(m.note, lang)}
                    </p>
                  )}
                  {res.length > 0 && (
                    <div className="mt-2 grid w-full gap-2 sm:min-w-[22rem]">
                      {res.map((r) => (
                        <ResourceMini key={r.id} r={r} tone="bg-cream-2" />
                      ))}
                    </div>
                  )}
                  {m.card && <div className="mt-2 w-full">{renderCard(m)}</div>}
                </div>
              </motion.li>
            );
          })}
          {thinking && (
            <li className="flex items-center gap-2" aria-live="off">
              <BondhuFace size={32} mood="thinking" warm={warm} />
              <span className="flex items-center gap-2 rounded-3xl rounded-bl-lg border border-line bg-white px-4 py-3 text-[13px] text-muted">
                <ThinkingDots />
                <span className="sr-only">{tx(ui.statusThinking, lang)}</span>
              </span>
            </li>
          )}
        </ol>
        {footer && <div className="mx-auto mt-4 max-w-[720px]">{footer}</div>}
      </div>

      <AnimatePresence>
        {(unseen || far) && (
          <motion.button
            type="button"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            onClick={() => {
              toBottom();
              setUnseen(false);
            }}
            className="absolute bottom-3 left-1/2 inline-flex min-h-11 -translate-x-1/2 items-center gap-1.5 rounded-full bg-teal px-4 text-[13.5px] font-semibold text-white shadow-lift"
          >
            {unseen ? <Sparkles className="size-4 text-sun" aria-hidden="true" /> : <ArrowDown className="size-4" aria-hidden="true" />}
            {tx(unseen ? ui.newMsg : ui.toBottom, lang)}
          </motion.button>
        )}
      </AnimatePresence>
    </div>
  );
}
