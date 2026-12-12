"use client";

import { ArrowDown, Heart, HeartHandshake, Lock, MessageCircleHeart, Sparkles } from "lucide-react";
import { useMotionValue, useSpring, useTransform } from "motion/react";
import { motion } from "@/lib/reveal";
import { useRef, type PointerEvent } from "react";
import Image from "next/image";
import { BondhuFace } from "@/components/chat/BondhuFace";
import { RevealWords, RotatingWords } from "@/components/resources/Scenes";
import { smoothScrollTo } from "@/lib/smoothScroll";
import { useLang } from "@/components/resources/shared";
import { useReducedMotionSafe } from "@/hooks/useReducedMotionSafe";
import { practice } from "@/lib/family/content";
import type { Bi } from "@/lib/legal/types";
import { PracticeChat } from "./PracticeChat";

const noop = () => {};
const b = (bn: string, en: string): Bi => ({ bn, en });
const ease = [0.22, 1, 0.36, 1] as const;

const words = [b("মন দিয়ে শোনা", "listening"), b("বিশ্বাস করা", "believing"), b("ভালোবাসা", "love"), b("ধৈর্য", "patience")];


const floaters = [
  { Icon: Heart, pos: "left-[4%] top-[8%]", size: "size-6", color: "text-coral", fill: true, anim: "em-float" },
  { Icon: Sparkles, pos: "right-[6%] top-[2%]", size: "size-6", color: "text-sun", fill: false, anim: "em-float-r" },
  { Icon: Heart, pos: "right-[2%] bottom-[24%]", size: "size-5", color: "text-teal", fill: true, anim: "em-float" },
  { Icon: Heart, pos: "left-[10%] bottom-[18%]", size: "size-4", color: "text-coral/70", fill: true, anim: "em-float-r" },
];

/** The visitor's family illustrations (soft ovals). */
const scenes: { src: string; w: number; h: number; cap: Bi }[] = [
  { src: "/illustrations/family/family-tea.webp", w: 900, h: 662, cap: b("একসাথে সময় কাটান", "Spend time together") },
  { src: "/illustrations/family/family-hug.webp", w: 900, h: 638, cap: b("জড়িয়ে ধরুন, আশ্বস্ত করুন", "Hold them, reassure them") },
  { src: "/illustrations/family/family-kitchen.webp", w: 900, h: 630, cap: b("ছোট কাজে পাশে থাকুন", "Be there in small things") },
  { src: "/illustrations/family/family-cake.webp", w: 900, h: 673, cap: b("ছোট আনন্দগুলো ভাগ করুন", "Share the small joys") },
];

function Scene({ s, i, sizes }: { s: (typeof scenes)[number]; i: number; sizes: string }) {
  const lang = useLang();
  const reduce = useReducedMotionSafe();
  return (
    <motion.figure initial={reduce ? false : { opacity: 0, y: 18 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.45, delay: 0.1 + i * 0.08, ease }} className="text-center">
      <div className={reduce ? "" : i % 2 ? "em-float-r" : "em-float"}>
        <Image src={s.src} alt="" width={s.w} height={s.h} sizes={sizes} className={`h-auto w-full transition-transform duration-500 hover:scale-[1.05] ${i % 2 ? "hover:-rotate-2" : "hover:rotate-2"}`} />
      </div>
      <figcaption className="-mt-1 font-hand text-[1.05rem] leading-tight text-teal-dark">{s.cap[lang]}</figcaption>
    </motion.figure>
  );
}

/**
 * Family page: a short, warm introduction with the visitor's family illustrations, and the
 * practice chatbot (a fictional role-play — nothing is stored or sent).
 */
export function FamilyGuide() {
  const lang = useLang();
  const reduce = useReducedMotionSafe();
  const heroRef = useRef<HTMLDivElement>(null);
  const px = useMotionValue(0);
  const py = useMotionValue(0);
  const rotY = useSpring(useTransform(px, [-1, 1], [-7, 7]), { stiffness: 120, damping: 16 });
  const rotX = useSpring(useTransform(py, [-1, 1], [5, -5]), { stiffness: 120, damping: 16 });
  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    if (reduce || e.pointerType !== "mouse" || !heroRef.current) return;
    const r = heroRef.current.getBoundingClientRect();
    px.set(((e.clientX - r.left) / r.width) * 2 - 1);
    py.set(((e.clientY - r.top) / r.height) * 2 - 1);
  };
  const rise = (d: number) => (reduce ? {} : { initial: { opacity: 0, y: 16 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.45, delay: d, ease } });

  return (
    <div className="pb-12">
      {/* intro */}
      <section aria-labelledby="fam-title" className="relative isolate overflow-hidden">
        <div aria-hidden="true" className="absolute inset-0 -z-10 bg-linear-to-b from-cream-2 via-cream to-cream" />
        <div aria-hidden="true" className="absolute -right-32 -top-32 -z-10 size-104 rounded-full bg-mint/60 blur-3xl" />
        <div aria-hidden="true" className="absolute -bottom-32 -left-24 -z-10 size-88 rounded-full bg-peach/70 blur-3xl" />
        <div className="mx-auto grid max-w-6xl items-center gap-6 px-4 pb-6 pt-8 sm:px-6 lg:grid-cols-[1.05fr_1fr] lg:pt-10">
          <div className="min-w-0">
            <motion.p {...rise(0)} className="flex w-fit items-center gap-2 rounded-full bg-mint px-3 py-1 text-[13.5px] font-semibold text-teal">
              <HeartHandshake className="size-4" aria-hidden="true" />
              {lang === "bn" ? "পরিবারের জন্য" : "For families"}
            </motion.p>
            <h1 id="fam-title" className="mt-3 text-[clamp(1.8rem,4vw,2.8rem)] font-bold leading-[1.15] text-heading">
              <RevealWords text={lang === "bn" ? "আপনার পাশে থাকাই তার সবচেয়ে বড় শক্তি" : "You being there is their greatest strength"} delay={0.1} />
              <span className="mt-1 block text-[0.66em] leading-tight text-heading/90">
                {lang === "bn" ? "সবচেয়ে বড় সাহায্য — " : "The biggest help — "}
                <RotatingWords words={words.map((w) => w[lang])} />
              </span>
            </h1>
            <motion.p {...rise(0.14)} className="mt-3 max-w-xl text-[16px] leading-relaxed text-muted">
              {lang === "bn"
                ? "প্রিয়জন যখন অনলাইনে হয়রানির কথা বলে, প্রথম কয়েকটি কথাই সবচেয়ে গুরুত্বপূর্ণ। নিচে বন্ধুর সাথে অনুশীলন করে নিন।"
                : "When a loved one tells you about online abuse, the first few words matter most. Practise with Bondhu below."}
            </motion.p>
            <motion.div {...rise(0.6)} className="mt-6">
              <button type="button" onClick={() => smoothScrollTo("#practice-title")} className="group relative inline-flex min-h-12 items-center gap-2 overflow-hidden rounded-full bg-teal px-6 text-[15.5px] font-bold text-white shadow-[0_12px_26px_-12px_rgb(23_111_101/0.8)] transition hover:-translate-y-0.5 hover:bg-teal-600">
                <span aria-hidden="true" className="absolute inset-y-0 -left-1/2 w-1/3 -skew-x-12 bg-white/25 transition-transform duration-700 group-hover:translate-x-[420%]" />
                <MessageCircleHeart className="size-4.5" aria-hidden="true" />
                {lang === "bn" ? "অনুশীলন শুরু করুন" : "Start practising"}
                <ArrowDown className={`size-4 ${reduce ? "" : "animate-bounce"}`} aria-hidden="true" />
              </button>
            </motion.div>
          </div>
          <motion.div
            ref={heroRef}
            onPointerMove={onMove}
            onPointerLeave={() => { px.set(0); py.set(0); }}
            initial={reduce ? false : { opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.6, delay: 0.15, ease }}
            className="relative mx-auto w-full max-w-lg"
            style={{ perspective: 900 }}
            aria-hidden="true"
          >
            <motion.div style={reduce ? undefined : { rotateX: rotX, rotateY: rotY, transformStyle: "preserve-3d" }}>
              <div className={reduce ? "" : "em-float"}>
                <Image src="/illustrations/family/family-sofa.webp" alt="" width={884} height={585} priority sizes="(min-width:1024px) 512px, 90vw" className="h-auto w-full" />
              </div>
            </motion.div>
            {/* floating hearts and sparkles */}
            {floaters.map((f, i) => (
              <motion.span key={i} initial={reduce ? false : { opacity: 0, scale: 0 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.6 + i * 0.12, type: "spring", stiffness: 260, damping: 16 }} className={`absolute ${f.pos}`}>
                <span className={`block ${reduce ? "" : f.anim}`} style={{ animationDelay: `${-i * 1.3}s` }}>
                  <f.Icon className={`${f.size} ${f.color}`} fill={f.fill ? "currentColor" : "none"} />
                </span>
              </motion.span>
            ))}
            <span className="absolute bottom-[6%] left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-teal px-4 py-1.5 text-[13px] font-bold text-white shadow-lift">
              {lang === "bn" ? "আমরা একসাথে" : "We're together"}
            </span>
          </motion.div>
        </div>
      </section>

      {/* chat, with the family scenes beside it on wide screens */}
      <div className="mx-auto grid max-w-375 items-start gap-6 px-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,48rem)_minmax(0,1fr)]">
        <aside aria-hidden="true" className="hidden space-y-8 pt-14 xl:block">
          {scenes.slice(0, 2).map((s, i) => (
            <Scene key={s.src} s={s} i={i} sizes="260px" />
          ))}
        </aside>

        <section aria-labelledby="practice-title" className="min-w-0 pt-4">
          <motion.div initial={reduce ? false : { opacity: 0, y: 12 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.35 }} className="mb-4 flex items-center gap-3">
            <span className="grid size-14 shrink-0 place-items-center rounded-full bg-white shadow-soft">
              <BondhuFace size={46} warm />
            </span>
            <div className="min-w-0">
              <h2 id="practice-title" className="text-[clamp(1.3rem,3.2vw,1.7rem)] font-bold leading-tight text-heading">{practice.title[lang]}</h2>
              <p className="text-[14.5px] leading-snug text-muted">{practice.body[lang]}</p>
            </div>
          </motion.div>
          <div className="relative isolate">
            <div aria-hidden="true" className={`absolute -inset-3 -z-10 rounded-[40px] bg-linear-to-r from-mint via-peach to-sun blur-2xl ${reduce ? "opacity-50" : "fam-glow"}`} />
            <PracticeChat seed={null} onSeedUsed={noop} />
          </div>
          <p className="mt-3 flex items-start gap-1.5 text-[12.5px] text-muted">
            <Lock className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
            {practice.privacy[lang]}
          </p>
        </section>

        <aside aria-hidden="true" className="hidden space-y-8 pt-14 xl:block">
          {scenes.slice(2).map((s, i) => (
            <Scene key={s.src} s={s} i={i + 1} sizes="260px" />
          ))}
        </aside>
      </div>

      {/* smaller screens: the scenes below the chat */}
      <div className="mx-auto mt-8 grid max-w-3xl grid-cols-2 gap-x-4 gap-y-6 px-4 xl:hidden" aria-hidden="true">
        {scenes.map((s, i) => (
          <Scene key={s.src} s={s} i={i} sizes="45vw" />
        ))}
      </div>
    </div>
  );
}
