"use client";

import { ArrowRight, Check, ChevronLeft, ChevronRight, CloudRain, Ear, Eye, EyeOff, Hand, Heart, Moon, Pause, Phone, Play, RotateCcw, Sparkles, Square, Sun, Utensils, Wind } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";
import { useReducedMotionSafe } from "@/hooks/useReducedMotionSafe";
import type { Bi } from "@/lib/legal/types";
import { smoothScrollTo } from "@/lib/smoothScroll";
import { ui } from "@/lib/resources/ui";
import type { CardLine } from "./PocketCard";
import { RevealWords, SceneBanner } from "./Scenes";
import { SectionTitle, tx, useLang } from "./shared";
import { digits } from "@/lib/i18n/digits";

const b = (bn: string, en: string): Bi => ({ bn, en });
const senses = [
  { Icon: Eye, n: 5, name: b("দেখা", "Sight"), t: b("চারপাশে ৫টি জিনিস দেখুন", "Notice 5 things you can see"), hint: b("যেমন: জানালা, একটি রং, আপনার হাত", "e.g. a window, a colour, your hand"), tone: "bg-mint" },
  { Icon: Hand, n: 4, name: b("ছোঁয়া", "Touch"), t: b("৪টি জিনিস ছুঁয়ে দেখুন", "Touch 4 things around you"), hint: b("যেমন: কাপড়, টেবিল, ঠান্ডা পানি", "e.g. fabric, a table, cool water"), tone: "bg-peach" },
  { Icon: Ear, n: 3, name: b("শোনা", "Hearing"), t: b("৩টি শব্দ শুনুন", "Listen for 3 sounds"), hint: b("যেমন: পাখি, পাখার শব্দ, নিজের শ্বাস", "e.g. birds, a fan, your own breath"), tone: "bg-sun/60" },
  { Icon: Wind, n: 2, name: b("গন্ধ", "Smell"), t: b("২টি গন্ধ খেয়াল করুন", "Notice 2 smells"), hint: b("যেমন: চা, সাবান, বাতাস", "e.g. tea, soap, fresh air"), tone: "bg-mint" },
  { Icon: Utensils, n: 1, name: b("স্বাদ", "Taste"), t: b("১টি স্বাদ খেয়াল করুন", "Notice 1 taste"), hint: b("যেমন: এক চুমুক পানি", "e.g. a sip of water"), tone: "bg-peach" },
];
const comforts = [
  b("আপনি যা অনুভব করছেন, তা স্বাভাবিক।", "What you are feeling is understandable."),
  b("একটু বিশ্রাম নেওয়াও এগিয়ে যাওয়া।", "Resting is also a step forward."),
  b("সাহায্য চাওয়া সাহসের কাজ।", "Asking for help takes courage."),
  b("আজ শুধু একটা ছোট কাজই যথেষ্ট।", "Just one small thing today is enough."),
];

type Phase = "idle" | "run" | "pause" | "done";

function Breathing() {
  const lang = useLang();
  const reduce = useReducedMotionSafe();
  const [phase, setPhase] = useState<Phase>("idle");
  const [left, setLeft] = useState(60);
  const inhale = Math.floor((60 - left) / 4) % 2 === 0;

  useEffect(() => {
    if (phase !== "run") return;
    const id = setInterval(() => {
      setLeft((l) => {
        if (l <= 1) {
          setPhase("done");
          return 0;
        }
        return l - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [phase]);

  const start = () => {
    setLeft(60);
    setPhase("run");
  };
  const fmt = (v: number) => v.toLocaleString(lang === "bn" ? "bn-BD" : "en");
  const btn = "inline-flex min-h-12 items-center gap-2 rounded-full px-5 text-[14.5px] font-bold transition hover:-translate-y-0.5";

  return (
    <div id="care-breathe" className="scroll-mt-40 flex flex-col items-center rounded-[28px] border border-line bg-white p-6 text-center shadow-soft">
      <h3 className="text-[17px] font-bold text-heading">{tx(ui.care.breathe, lang)}</h3>
      <div className="relative my-6 grid size-52 place-items-center">
        <span aria-hidden="true" className="absolute inset-0 rounded-full bg-sage" />
        <motion.span
          aria-hidden="true"
          className="absolute inset-6 rounded-full bg-linear-to-br from-mint to-teal/60"
          animate={phase === "run" && !reduce ? { scale: inhale ? 1.18 : 0.78 } : { scale: 0.9 }}
          transition={{ duration: phase === "run" ? 4 : 0.6, ease: "easeInOut" }}
        />
        <span className="relative text-[18px] font-bold text-teal-dark" aria-live="polite">
          {phase === "run" || phase === "pause" ? tx(inhale ? ui.care.in : ui.care.out, lang) : phase === "done" ? "✓" : tx(ui.care.start, lang)}
        </span>
      </div>
      {(phase === "run" || phase === "pause") && <p className="mb-3 text-[13px] text-muted">{fmt(left)} {tx(ui.care.left, lang)}</p>}
      {phase === "done" && <p className="mb-3 text-[14px] font-semibold text-teal">{tx(ui.care.finished, lang)}</p>}
      <div className="flex flex-wrap justify-center gap-2">
        {phase === "idle" || phase === "done" ? (
          <button type="button" onClick={start} className={`${btn} bg-teal text-white hover:bg-teal-600`}>
            <Play className="size-4.5" aria-hidden="true" />
            {tx(ui.care.start, lang)}
          </button>
        ) : (
          <>
            <button type="button" onClick={() => setPhase(phase === "run" ? "pause" : "run")} className={`${btn} bg-teal text-white hover:bg-teal-600`}>
              {phase === "run" ? <Pause className="size-4.5" aria-hidden="true" /> : <Play className="size-4.5" aria-hidden="true" />}
              {tx(phase === "run" ? ui.care.pause : ui.care.resume, lang)}
            </button>
            <button type="button" onClick={() => { setPhase("idle"); setLeft(60); }} className={`${btn} border border-line text-teal`}>
              <Square className="size-4" aria-hidden="true" />
              {tx(ui.care.stop, lang)}
            </button>
          </>
        )}
      </div>
    </div>
  );
}

/** 5-4-3-2-1 grounding: tap a circle for each thing noticed; a short finish screen at the end. */
function Grounding() {
  const lang = useLang();
  const [step, setStep] = useState(0);
  const [tapped, setTapped] = useState(0);
  const done = step === senses.length;
  const s = senses[Math.min(step, senses.length - 1)];
  const num = (v: number) => v.toLocaleString(lang === "bn" ? "bn-BD" : "en");
  const go = (to: number) => {
    setStep(to);
    setTapped(0);
  };
  const full = tapped >= s.n;

  return (
    <div id="care-ground" className="scroll-mt-40 flex flex-col rounded-[28px] border border-line bg-linear-to-br from-sage to-cream-2 p-6 shadow-soft">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-[17px] font-bold text-heading">{tx(ui.care.grounding, lang)}</h3>
        {!done && (
          <span className="rounded-full bg-white px-2.5 py-0.5 text-[12px] font-bold text-teal shadow-soft">
            {lang === "bn" ? `ধাপ ${num(step + 1)} / ${num(senses.length)}` : `Step ${step + 1} / ${senses.length}`}
          </span>
        )}
      </div>
      <div className="mt-2 flex gap-1.5" aria-hidden="true">
        {senses.map((_, i) => <span key={i} className={`h-1.5 flex-1 rounded-full transition-colors duration-500 ${i < step || done ? "bg-teal" : i === step ? "bg-teal/50" : "bg-white"}`} />)}
      </div>

      <AnimatePresence mode="wait">
        {done ? (
          <motion.div key="done" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} className="my-5 flex flex-1 flex-col items-center justify-center text-center" aria-live="polite">
            <span className="grid size-20 place-items-center rounded-full bg-teal text-white shadow-lift">
              <Sparkles className="size-9 text-sun" aria-hidden="true" />
            </span>
            <p className="mt-4 text-[17px] font-bold text-teal-dark">{lang === "bn" ? "খুব ভালো করেছেন।" : "Well done."}</p>
            <p className="mt-1 max-w-56 text-[14px] text-muted">{lang === "bn" ? "এই মুহূর্তে আপনি এখানে আছেন। যতবার দরকার, আবার করতে পারেন।" : "You are here, right now. Repeat it whenever you need."}</p>
            <button type="button" onClick={() => go(0)} className="mt-4 inline-flex min-h-11 items-center gap-1.5 rounded-full bg-white px-4 text-[13.5px] font-semibold text-teal shadow-soft hover:bg-mint">
              <RotateCcw className="size-4" aria-hidden="true" />
              {lang === "bn" ? "আবার শুরু করুন" : "Start again"}
            </button>
          </motion.div>
        ) : (
          <motion.div key={step} initial={{ opacity: 0, rotateY: -30 }} animate={{ opacity: 1, rotateY: 0 }} exit={{ opacity: 0, rotateY: 30 }} transition={{ duration: 0.3 }} style={{ transformPerspective: 800 }} className="my-5 flex flex-1 flex-col items-center justify-center text-center" aria-live="polite">
            <span className={`mb-3 rounded-full px-3 py-0.5 text-[12.5px] font-bold text-teal-dark ${s.tone}`}>{tx(s.name, lang)}</span>
            <span className="relative grid size-18 place-items-center rounded-3xl bg-white text-teal shadow-lift">
              <s.Icon className="size-8" aria-hidden="true" />
              <span className="absolute -right-2 -top-2 grid size-7 place-items-center rounded-full bg-coral text-[14px] font-bold text-white">{num(s.n)}</span>
            </span>
            <p className="mt-3 text-[16px] font-semibold text-teal-dark">{tx(s.t, lang)}</p>
            <p className="mt-0.5 text-[13px] text-muted">{tx(s.hint, lang)}</p>
            {/* tap-to-count */}
            <div className="mt-4 flex justify-center gap-2">
              {Array.from({ length: s.n }, (_, i) => {
                const on = i < tapped;
                return (
                  <motion.button
                    key={i}
                    type="button"
                    onClick={() => setTapped(on ? i : i + 1)}
                    whileTap={{ scale: 0.85 }}
                    animate={on ? { scale: [1, 1.2, 1] } : { scale: 1 }}
                    aria-pressed={on}
                    aria-label={lang === "bn" ? `${num(i + 1)} নম্বর খেয়াল করেছি` : `Noticed ${i + 1}`}
                    className={`grid size-10 place-items-center rounded-full border-2 text-[13px] font-bold transition-colors ${on ? "border-teal bg-teal text-white" : "border-teal/30 bg-white text-teal/60 hover:border-teal"}`}
                  >
                    {on ? <Check className="size-4" aria-hidden="true" /> : num(i + 1)}
                  </motion.button>
                );
              })}
            </div>
            <p className={`mt-2 h-5 text-[12.5px] font-semibold transition-opacity ${full ? "text-teal opacity-100" : "opacity-0"}`}>
              {lang === "bn" ? "চমৎকার! পরের ধাপে যান →" : "Lovely! On to the next step →"}
            </p>
          </motion.div>
        )}
      </AnimatePresence>

      {!done && (
        <div className="flex justify-between gap-2">
          <button type="button" disabled={step === 0} onClick={() => go(step - 1)} className="grid size-12 place-items-center rounded-full bg-white text-teal shadow-soft disabled:opacity-40" aria-label={lang === "bn" ? "আগের ধাপ" : "Previous step"}>
            <ChevronLeft className="size-5" aria-hidden="true" />
          </button>
          <button type="button" onClick={() => go(step + 1)} className={`grid size-12 place-items-center rounded-full bg-teal text-white shadow-soft transition ${full ? "animate-heartbeat" : ""}`} aria-label={lang === "bn" ? "পরের ধাপ" : "Next step"}>
            <ChevronRight className="size-5" aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
}

const COMFORT_MS = 5000;

/** Reassurance card: changes on its own (pauses on hover/focus, still for reduced motion). */
function Comfort() {
  const lang = useLang();
  const reduce = useReducedMotionSafe();
  const [c, setC] = useState(0);
  const [hold, setHold] = useState(false);
  const auto = !reduce && !hold;

  useEffect(() => {
    if (!auto) return;
    const id = setTimeout(() => setC((v) => (v + 1) % comforts.length), COMFORT_MS);
    return () => clearTimeout(id);
  }, [auto, c]);

  return (
    <div
      onPointerEnter={() => setHold(true)}
      onPointerLeave={() => setHold(false)}
      onFocus={() => setHold(true)}
      onBlur={() => setHold(false)}
      className="relative overflow-hidden rounded-[28px] bg-peach p-6 shadow-soft"
    >
      <Heart aria-hidden="true" className="absolute -bottom-4 -right-4 size-24 text-coral/20 animate-heartbeat" />
      <AnimatePresence mode="wait">
        <motion.p
          key={c}
          initial={{ opacity: 0, rotateX: -50, y: 10 }}
          animate={{ opacity: 1, rotateX: 0, y: 0 }}
          exit={{ opacity: 0, rotateX: 50, y: -10, filter: "blur(4px)" }}
          transition={{ duration: 0.45 }}
          style={{ transformPerspective: 600 }}
          className="relative min-h-[3.2em] text-[18px] font-bold leading-snug text-teal-dark"
        >
          <RevealWords text={tx(comforts[c], lang)} />
        </motion.p>
      </AnimatePresence>
      {/* progress to the next message */}
      <div aria-hidden="true" className="relative mt-3 flex gap-1.5">
        {comforts.map((_, i) => (
          <span key={i} className="h-1 flex-1 overflow-hidden rounded-full bg-white/70">
            {i === c ? (
              <motion.span
                key={`${c}-${auto}`}
                className="block h-full rounded-full bg-coral"
                initial={{ width: auto ? "0%" : "100%" }}
                animate={{ width: "100%" }}
                transition={{ duration: auto ? COMFORT_MS / 1000 : 0, ease: "linear" }}
              />
            ) : (
              <span className={`block h-full rounded-full ${i < c ? "bg-coral/50" : ""}`} />
            )}
          </span>
        ))}
      </div>
    </div>
  );
}

const moods = [
  { id: "heavy", Icon: CloudRain, label: b("ভারী লাগছে", "Feeling heavy"), tip: b("কারও সাথে কথা বললে ভারটা একটু হালকা হতে পারে। আপনি একা নন।", "Talking to someone can lighten the load a little. You are not alone."), tone: "bg-peach" },
  { id: "restless", Icon: Wind, label: b("অস্থির লাগছে", "Restless"), tip: b("ধীরে ধীরে শ্বাস নিলে শরীর একটু শান্ত হয়।", "Slow breathing can help your body settle."), go: "care-breathe", cta: b("শ্বাসের অনুশীলন", "Breathing exercise"), tone: "bg-mint" },
  { id: "scattered", Icon: Eye, label: b("মন এলোমেলো", "Scattered"), tip: b("চারপাশে মন দিলে এই মুহূর্তে ফিরে আসা সহজ হয়।", "Noticing what's around you can bring you back to now."), go: "care-ground", cta: b("পাঁচ ইন্দ্রিয়ের অনুশীলন", "Five senses exercise"), tone: "bg-sun/60" },
  { id: "tired", Icon: Moon, label: b("ক্লান্ত", "Tired"), tip: b("বিশ্রাম নেওয়াও যত্ন। এক গ্লাস পানি খান, কিছুক্ষণ চোখ বন্ধ করে বসুন।", "Resting is care too. Have a glass of water and close your eyes for a while."), tone: "bg-sage" },
  { id: "better", Icon: Sun, label: b("একটু ভালো", "A bit better"), tip: b("শুনে ভালো লাগলো। চাইলে জরুরি নম্বরগুলো একটা কার্ডে রেখে দিন।", "Glad to hear it. You could keep key numbers on a card."), go: "pocket", cta: b("পকেট কার্ড বানান", "Make a pocket card"), tone: "bg-mint" },
];

/** "How are you feeling?" — suggests a gentle next step. The answer is kept only on screen, never saved. */
function MoodCheck({ talk }: { talk: CardLine | null }) {
  const lang = useLang();
  const [m, setM] = useState<string | null>(null);
  const sel = moods.find((x) => x.id === m);
  return (
    <div className="rounded-[28px] border border-line bg-white p-5 shadow-soft">
      <h3 className="text-[15px] font-bold text-heading">{lang === "bn" ? "এই মুহূর্তে কেমন লাগছে?" : "How are you feeling right now?"}</h3>
      <div className="mt-3 flex flex-wrap gap-1.5" role="radiogroup" aria-label={lang === "bn" ? "অনুভূতি বেছে নিন" : "Choose a feeling"}>
        {moods.map((x) => {
          const on = x.id === m;
          return (
            <motion.button
              key={x.id}
              type="button"
              role="radio"
              aria-checked={on}
              whileTap={{ scale: 0.92 }}
              onClick={() => setM(on ? null : x.id)}
              className={`inline-flex min-h-10 items-center gap-1.5 rounded-full border px-3 text-[13px] font-semibold transition ${on ? "border-teal bg-teal text-white shadow-soft" : `border-transparent text-teal-dark hover:-translate-y-0.5 ${x.tone}`}`}
            >
              <x.Icon className={`size-4 ${on ? "text-sun" : "text-teal"}`} aria-hidden="true" />
              {tx(x.label, lang)}
            </motion.button>
          );
        })}
      </div>
      <AnimatePresence mode="wait">
        {sel ? (
          <motion.div key={sel.id} initial={{ opacity: 0, y: 8, height: 0 }} animate={{ opacity: 1, y: 0, height: "auto" }} exit={{ opacity: 0, y: -6, height: 0 }} transition={{ duration: 0.3 }} className="overflow-hidden" aria-live="polite">
            <div className="mt-3 rounded-2xl bg-cream-2 p-3.5">
              <p className="text-[14px] leading-relaxed text-teal-dark">
                <RevealWords text={tx(sel.tip, lang)} />
              </p>
              {sel.id === "heavy" && talk ? (
                <a href={`tel:${talk.phone.replace(/[^\d+]/g, "")}`} className="mt-2.5 flex min-h-11 items-center justify-between gap-2 rounded-xl bg-teal px-3.5 text-[13.5px] font-bold text-white transition hover:bg-teal-600">
                  <span>{tx(talk.label, lang)}</span>
                  <span className="flex shrink-0 items-center gap-1.5 whitespace-nowrap"><Phone className="size-4" aria-hidden="true" />{digits(talk.phone, lang)}</span>
                </a>
              ) : sel.go && sel.cta ? (
                <button type="button" onClick={() => smoothScrollTo(`#${sel.go}`)} className="group mt-2.5 inline-flex min-h-11 items-center gap-1.5 rounded-full bg-teal px-4 text-[13.5px] font-bold text-white transition hover:bg-teal-600">
                  {tx(sel.cta, lang)}
                  <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                </button>
              ) : null}
            </div>
          </motion.div>
        ) : (
          <motion.p key="none" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="mt-3 text-[12.5px] text-muted">
            {lang === "bn" ? "একটি বেছে নিন — একটা ছোট পরামর্শ দেখাবে।" : "Pick one to see a small suggestion."}
          </motion.p>
        )}
      </AnimatePresence>
      <p className="mt-3 flex items-center gap-1.5 text-[11.5px] text-muted">
        <EyeOff className="size-3.5 text-teal" aria-hidden="true" />
        {lang === "bn" ? "আপনার উত্তর কোথাও সেভ হয় না।" : "Your answer is never saved."}
      </p>
    </div>
  );
}

export function SelfCare({ talk }: { talk: CardLine | null }) {
  const lang = useLang();
  return (
    <section id="care" aria-labelledby="care-title" className="scroll-mt-32 pb-6 pt-16">
      <SectionTitle id="care-title" title={tx(ui.care.title, lang)} sub={tx(ui.care.sub, lang)} />
      <SceneBanner kind="care" />
      <div className="mt-6 grid gap-4 lg:grid-cols-3">
        <Grounding />

        <Breathing />

        {/* reassurance + mood check-in */}
        <div className="flex flex-col gap-4">
          <Comfort />

          <MoodCheck talk={talk} />
        </div>
      </div>
    </section>
  );
}
