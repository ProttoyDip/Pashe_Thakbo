"use client";

import { ArrowRight, ArrowUp, ClipboardCheck, CreditCard, EyeOff, Flower2, Keyboard, MessageCircleHeart, Phone, ShieldCheck, type LucideIcon } from "lucide-react";
import { AnimatePresence, motion, useScroll, useSpring } from "motion/react";
import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { useReducedMotionSafe } from "@/hooks/useReducedMotionSafe";
import { routes } from "@/lib/routes";
import { smoothScrollTo } from "@/lib/smoothScroll";
import type { Bi } from "@/lib/legal/types";
import type { CardLine } from "./PocketCard";
import { tx, useLang } from "./shared";

const b = (bn: string, en: string): Bi => ({ bn, en });

/** Section names, used only to label where the reader is on the page. */
const sectionNames: { id: string; name: Bi }[] = [
  { id: "overview", name: b("সারসংক্ষেপ", "Overview") },
  { id: "helplines", name: b("হেল্পলাইন ও রিসোর্স", "Helplines & resources") },
  { id: "platforms", name: b("প্ল্যাটফর্মে রিপোর্ট", "Platform reporting") },
  { id: "guides", name: b("ধাপে ধাপে গাইড", "Step-by-step guides") },
  { id: "helpers", name: b("পরিবার ও সহায়তাকারী", "Family & helpers") },
  { id: "pocket", name: b("পকেট সহায়তা কার্ড", "Pocket card") },
  { id: "checklists", name: b("চেকলিস্ট", "Checklists") },
  { id: "care", name: b("মানসিক যত্ন", "Self-care") },
];

/**
 * Sticky desktop side panel: reading progress, verified emergency numbers,
 * a privacy reminder with the quick-exit key, and back to top.
 * Numbers come from the caller (verified library / central emergency list only).
 */
export function SideRail({ lines }: { lines: CardLine[] }) {
  const lang = useLang();
  const { scrollYProgress } = useScroll();
  const progress = useSpring(scrollYProgress, { stiffness: 90, damping: 20 });
  const [pct, setPct] = useState(0);
  const [here, setHere] = useState(sectionNames[0]);

  useEffect(() => scrollYProgress.on("change", (v) => setPct(Math.round(v * 100))), [scrollYProgress]);
  useEffect(() => {
    const els = sectionNames.map((s) => document.getElementById(s.id)).filter((e): e is HTMLElement => !!e);
    const pick = () => {
      const line = window.innerHeight * 0.4;
      let cur = sectionNames[0];
      for (const el of els) if (el.getBoundingClientRect().top <= line) cur = sectionNames.find((s) => s.id === el.id) ?? cur;
      setHere(cur);
    };
    pick();
    const io = new IntersectionObserver(pick, { rootMargin: "-40% 0px -59% 0px" });
    els.forEach((e) => io.observe(e));
    return () => io.disconnect();
  }, []);

  const num = (v: number) => v.toLocaleString(lang === "bn" ? "bn-BD" : "en");
  const R = 26;

  return (
    <aside aria-label={lang === "bn" ? "দ্রুত সহায়তা" : "Quick help"} className="hidden lg:sticky lg:top-32 lg:block lg:self-start">
      <div className="space-y-3">
        {/* reading progress */}
        <div className="flex items-center gap-3 rounded-3xl border border-line bg-white p-3 shadow-soft">
          <div className="relative grid size-16 shrink-0 place-items-center">
            <svg viewBox="0 0 64 64" className="absolute inset-0 -rotate-90" aria-hidden="true">
              <circle cx="32" cy="32" r={R} fill="none" strokeWidth="6" className="stroke-sage" />
              <motion.circle cx="32" cy="32" r={R} fill="none" strokeWidth="6" strokeLinecap="round" className="stroke-teal" style={{ pathLength: progress }} />
            </svg>
            <span className="text-[13px] font-bold text-teal">{num(pct)}%</span>
          </div>
          <div className="min-w-0">
            <p className="text-[11.5px] font-semibold text-muted">{lang === "bn" ? "আপনি এখন পড়ছেন" : "You're reading"}</p>
            <motion.p key={here.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="text-[14px] font-bold leading-snug text-heading" aria-live="polite">
              {tx(here.name, lang)}
            </motion.p>
          </div>
        </div>

        {/* emergency numbers */}
        {lines.length > 0 && (
          <div className="rounded-3xl bg-teal-dark p-3.5 text-white shadow-lift">
            <p className="flex items-center gap-1.5 text-[13px] font-bold">
              <span className="relative flex size-2.5">
                <span className="absolute inline-flex size-full animate-ping rounded-full bg-coral opacity-70" />
                <span className="relative inline-flex size-2.5 rounded-full bg-coral" />
              </span>
              {lang === "bn" ? "এখনই কথা বলতে চাইলে" : "Need to talk now?"}
            </p>
            <ul className="mt-2.5 space-y-1.5">
              {lines.map((l, i) => (
                <li key={l.phone}>
                  <a
                    href={`tel:${l.phone.replace(/[^\d+]/g, "")}`}
                    className={`group flex min-h-11 items-center justify-between gap-2 rounded-2xl px-3 text-[12.5px] font-semibold transition hover:-translate-y-0.5 ${i === 0 ? "bg-danger text-white" : "bg-white/10 text-white hover:bg-white/20"}`}
                  >
                    <span className="min-w-0 truncate">{tx(l.label, lang)}</span>
                    <span className="flex shrink-0 items-center gap-1 text-[15px] font-bold">
                      <Phone className="size-3.5 transition-transform group-hover:rotate-12" aria-hidden="true" />
                      {l.phone}
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          </div>
        )}

        <TipCarousel />

        <button
          type="button"
          onClick={() => smoothScrollTo(0)}
          className="group flex min-h-11 w-full items-center justify-center gap-1.5 rounded-full border border-line bg-white text-[13px] font-semibold text-teal shadow-soft transition hover:-translate-y-0.5 hover:bg-sage"
        >
          <ArrowUp className="size-4 transition-transform group-hover:-translate-y-0.5" aria-hidden="true" />
          {lang === "bn" ? "উপরে যান" : "Back to top"}
        </button>
      </div>
    </aside>
  );
}

/* ------------------------------------------------------------------ */
/* Auto-scrolling tip cards                                            */
/* ------------------------------------------------------------------ */

type Tip = { id: string; Icon: LucideIcon; title: Bi; body: ReactNode; tone: string; go?: string; href?: string; cta?: Bi };

const TIP_MS = 4500;

function TipCarousel() {
  const lang = useLang();
  const reduce = useReducedMotionSafe();
  const [i, setI] = useState(0);
  const [hold, setHold] = useState(false);
  const bn = lang === "bn";

  const tips: Tip[] = [
    {
      id: "privacy", Icon: ShieldCheck, tone: "from-mint to-cream-2",
      title: b("আপনার গোপনীয়তা", "Your privacy"),
      body: (
        <span className="flex gap-1.5">
          <EyeOff className="mt-0.5 size-3.5 shrink-0 text-teal" aria-hidden="true" />
          {bn ? "লগইন লাগে না, কিছু সেভ হয় না।" : "No login, nothing is saved."}
        </span>
      ),
    },
    {
      id: "exit", Icon: Keyboard, tone: "from-peach to-cream-2",
      title: b("দ্রুত বের হন", "Leave quickly"),
      body: (
        <span>
          {bn ? "যেকোনো সময় চাপুন " : "Press "}
          <kbd className="rounded-md border border-teal/30 bg-white px-1.5 py-px font-mono text-[11.5px] font-bold text-teal shadow-[0_2px_0_rgb(23_111_101/0.2)]">Esc</kbd>
          {bn ? " — পাতাটি সাথে সাথে বদলে যাবে।" : " any time — the page changes at once."}
        </span>
      ),
    },
    {
      id: "pocket", Icon: CreditCard, tone: "from-sun/70 to-cream-2", go: "pocket", cta: b("কার্ড বানান", "Make the card"),
      title: b("পকেট সহায়তা কার্ড", "Pocket support card"),
      body: bn ? "জরুরি নম্বরগুলো ছোট কার্ডে সাথে রাখুন।" : "Keep key numbers on a small card.",
    },
    {
      id: "care", Icon: Flower2, tone: "from-sage to-cream-2", go: "care", cta: b("শুরু করুন", "Start"),
      title: b("একটু শান্ত হোন", "Take a calm moment"),
      body: bn ? "৬০ সেকেন্ডের শ্বাসের অনুশীলন করে দেখুন।" : "Try a 60-second breathing exercise.",
    },
    {
      id: "check", Icon: ClipboardCheck, tone: "from-mint to-cream-2", go: "checklists", cta: b("চেকলিস্ট দেখুন", "See checklists"),
      title: b("ধাপে ধাপে গুছিয়ে নিন", "Get organised"),
      body: bn ? "প্রমাণ আর অ্যাকাউন্ট নিরাপত্তার চেকলিস্ট।" : "Evidence and account-safety checklists.",
    },
    {
      id: "bondhu", Icon: MessageCircleHeart, tone: "from-peach to-cream-2", href: routes.assistant, cta: b("কথা বলুন", "Chat"),
      title: b("বন্ধু-এর সাথে কথা বলুন", "Talk with Bondhu"),
      body: bn ? "কোথা থেকে শুরু করবেন বুঝতে না পারলে।" : "When you're not sure where to start.",
    },
  ];

  useEffect(() => {
    if (reduce || hold) return;
    const id = setTimeout(() => setI((v) => (v + 1) % tips.length), TIP_MS);
    return () => clearTimeout(id);
  }, [reduce, hold, i, tips.length]);

  const t = tips[i];
  const cta = "mt-2.5 inline-flex min-h-9 items-center gap-1 rounded-full bg-teal px-3.5 text-[12.5px] font-bold text-white transition hover:bg-teal-600 group";

  return (
    <div
      onPointerEnter={() => setHold(true)}
      onPointerLeave={() => setHold(false)}
      onFocus={() => setHold(true)}
      onBlur={() => setHold(false)}
      className="flex gap-2"
      role="region"
      aria-roledescription={bn ? "স্লাইড" : "carousel"}
      aria-label={bn ? "টিপস" : "Tips"}
    >
      <div className="relative h-36 flex-1 overflow-hidden rounded-3xl border border-line shadow-soft" style={{ perspective: 700 }}>
        <AnimatePresence initial={false} mode="popLayout">
          <motion.div
            key={t.id}
            initial={reduce ? { opacity: 0 } : { y: "100%", rotateX: -25, opacity: 0 }}
            animate={{ y: 0, rotateX: 0, opacity: 1 }}
            exit={reduce ? { opacity: 0 } : { y: "-100%", rotateX: 25, opacity: 0 }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            className={`absolute inset-0 flex flex-col bg-linear-to-br p-3.5 ${t.tone}`}
            aria-live={hold ? "polite" : "off"}
          >
            <p className="flex items-center gap-1.5 text-[13px] font-bold text-teal-dark">
              <span className="grid size-7 place-items-center rounded-xl bg-white text-teal shadow-soft">
                <t.Icon className="size-4" aria-hidden="true" />
              </span>
              {tx(t.title, lang)}
            </p>
            <div className="mt-2 text-[12.5px] leading-snug text-ink/80">{t.body}</div>
            {t.cta && (
              <div className="mt-auto">
                {t.href ? (
                  <Link href={t.href} className={cta}>
                    {tx(t.cta, lang)}
                    <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                  </Link>
                ) : (
                  <button type="button" onClick={() => smoothScrollTo(`#${t.go}`)} className={cta}>
                    {tx(t.cta, lang)}
                    <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                  </button>
                )}
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
      {/* vertical dots: show position and let people pick a card */}
      <div className="flex flex-col justify-center gap-1.5">
        {tips.map((x, k) => (
          <button
            key={x.id}
            type="button"
            onClick={() => setI(k)}
            aria-label={tx(x.title, lang)}
            aria-current={k === i ? "true" : undefined}
            className="grid w-3 place-items-center py-0.5"
          >
            <span className={`w-1.5 rounded-full transition-all duration-500 ${k === i ? "h-5 bg-teal" : "h-1.5 bg-teal/25 hover:bg-teal/50"}`} />
          </button>
        ))}
      </div>
    </div>
  );
}
