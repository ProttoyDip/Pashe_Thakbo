"use client";

import { Sparkles } from "lucide-react";
import { AnimatePresence, useMotionValue, useSpring, useTransform } from "motion/react";
import { motion } from "@/lib/reveal";
import Image from "next/image";
import { useEffect, useRef, useState, type PointerEvent } from "react";
import { Leaf } from "@/components/animations/Decor";
import { useReducedMotionSafe } from "@/hooks/useReducedMotionSafe";
import type { Bi } from "@/lib/legal/types";
import { tx, useLang } from "./shared";

/** Illustrated scenes, cut from the original artwork (public/illustrations/resources). */
export const scenes = {
  laptop: { src: "/illustrations/resources/laptop.webp", w: 759, h: 822 },
  path: { src: "/illustrations/resources/path.webp", w: 721, h: 595 },
  arches: { src: "/illustrations/resources/arches.webp", w: 747, h: 676 },
  meadow: { src: "/illustrations/resources/meadow.webp", w: 880, h: 485 },
  writing: { src: "/illustrations/resources/writing.webp", w: 770, h: 868 },
  library: { src: "/illustrations/resources/library.webp", w: 738, h: 569 },
  walk: { src: "/illustrations/resources/walk.webp", w: 752, h: 840 },
} as const;
export type SceneId = keyof typeof scenes;

const b = (bn: string, en: string): Bi => ({ bn, en });

/* ------------------------------------------------------------------ */
/* Animated text                                                       */
/* ------------------------------------------------------------------ */

/** Word-by-word rise reveal (scroll only). Words stay readable to screen readers as one string. */
export function RevealWords({ text, className = "", delay = 0, inView = false }: { text: string; className?: string; delay?: number; inView?: boolean }) {
  const reduce = useReducedMotionSafe();
  const words = text.split(" ");
  const show = { opacity: 1, y: 0 };
  // Headings and mount-time lines never animate (UI review item 3): only scroll reveals (inView) move.
  if (!inView) return <span className={className}>{text}</span>;
  return (
    <span className={className}>
      <span className="sr-only">{text}</span>
      {words.map((w, i) => (
        <motion.span
          key={`${w}-${i}`}
          aria-hidden="true"
          className="inline-block whitespace-pre"
          initial={reduce ? false : { opacity: 0, y: "0.45em" }}
          whileInView={show}
          transition={{ duration: 0.3, delay: Math.min(0.3, delay + i * 0.03), ease: [0.22, 1, 0.36, 1] }}
        >
          {w}
          {i < words.length - 1 ? " " : ""}
        </motion.span>
      ))}
    </span>
  );
}

/** Cycles through words with a 3D flip; pauses for reduced motion (shows the first word). */
export function RotatingWords({ words, className = "" }: { words: string[]; className?: string }) {
  const reduce = useReducedMotionSafe();
  const [i, setI] = useState(0);
  useEffect(() => {
    if (reduce) return;
    const id = setInterval(() => setI((v) => (v + 1) % words.length), 2600);
    return () => clearInterval(id);
  }, [reduce, words.length]);
  return (
    <span className={`relative inline-grid align-bottom [perspective:600px] ${className}`}>
      {/* sizer keeps the line from jumping between words */}
      {words.map((w) => (
        <span key={w} aria-hidden="true" className="invisible col-start-1 row-start-1 whitespace-nowrap">{w}</span>
      ))}
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={words[i]}
          className="col-start-1 row-start-1 whitespace-nowrap bg-linear-to-r from-teal via-coral to-teal bg-[length:200%_100%] bg-clip-text text-transparent animate-[shine_4s_linear_infinite]"
          initial={{ rotateX: -90, opacity: 0, y: "0.3em" }}
          animate={{ rotateX: 0, opacity: 1, y: 0 }}
          exit={{ rotateX: 90, opacity: 0, y: "-0.3em" }}
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          style={{ transformOrigin: "50% 50% -0.4em" }}
        >
          {words[i]}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

/* ------------------------------------------------------------------ */
/* Hero: 3D shuffling deck of three scenes                             */
/* ------------------------------------------------------------------ */

const heroDeck: { id: SceneId; cap: Bi }[] = [
  { id: "laptop", cap: b("নিজের সময়ে জানুন", "Learn in your own time") },
  { id: "path", cap: b("এক পা, এক পা করে", "One step at a time") },
  { id: "arches", cap: b("একটু থেমে পড়ুন", "Pause and read") },
];
// slot 0 = front, 1 = back-left, 2 = back-right
const slots = [
  { x: "0%", y: "6%", z: 60, rotZ: -2, scale: 0.92, opacity: 1 },
  { x: "-42%", y: "-10%", z: -80, rotZ: -10, scale: 0.66, opacity: 0.95 },
  { x: "42%", y: "-14%", z: -110, rotZ: 9, scale: 0.62, opacity: 0.9 },
];

export function HeroScenes() {
  const lang = useLang();
  const reduce = useReducedMotionSafe();
  const ref = useRef<HTMLDivElement>(null);
  const [front, setFront] = useState(0);
  const [paused, setPaused] = useState(false);
  const px = useMotionValue(0);
  const py = useMotionValue(0);
  const sx = useSpring(px, { stiffness: 80, damping: 18 });
  const sy = useSpring(py, { stiffness: 80, damping: 18 });
  const rotY = useTransform(sx, [-1, 1], [-10, 10]);
  const rotX = useTransform(sy, [-1, 1], [7, -7]);

  useEffect(() => {
    if (reduce || paused) return;
    const id = setInterval(() => setFront((f) => (f + 1) % heroDeck.length), 4200);
    return () => clearInterval(id);
  }, [reduce, paused]);

  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    if (reduce || e.pointerType !== "mouse" || !ref.current) return;
    const r = ref.current.getBoundingClientRect();
    px.set(((e.clientX - r.left) / r.width) * 2 - 1);
    py.set(((e.clientY - r.top) / r.height) * 2 - 1);
  };

  return (
    <div
      ref={ref}
      onPointerMove={onMove}
      onPointerEnter={() => setPaused(true)}
      onPointerLeave={() => { px.set(0); py.set(0); setPaused(false); }}
      className="relative mx-auto aspect-[1/1.02] w-full max-w-sm sm:max-w-md"
      style={{ perspective: 1100 }}
      aria-hidden="true"
    >
      <div className="absolute inset-[6%] rounded-full bg-linear-to-br from-mint via-sage to-peach blur-[2px]" />
      <div className="absolute inset-[14%] rounded-full border-2 border-dashed border-teal/20 animate-[spin_60s_linear_infinite]" />
      <motion.div style={reduce ? undefined : { rotateX: rotX, rotateY: rotY, transformStyle: "preserve-3d" }} className="relative size-full">
        {heroDeck.map((s, i) => {
          const slot = slots[(i - front + heroDeck.length) % heroDeck.length];
          const sc = scenes[s.id];
          const isFront = slot === slots[0];
          return (
            <motion.figure
              key={s.id}
              initial={false}
              animate={{ x: slot.x, y: slot.y, z: slot.z, rotateZ: slot.rotZ, scale: slot.scale, opacity: slot.opacity }}
              transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 70, damping: 16 }}
              onClick={() => setFront(i)}
              className="absolute inset-x-[16%] top-[14%] cursor-pointer"
              style={{ zIndex: isFront ? 3 : slot === slots[1] ? 2 : 1, transformStyle: "preserve-3d" }}
            >
              <div className="overflow-hidden rounded-[26px] bg-white p-2 shadow-[0_30px_60px_-20px_rgb(22_75_73/0.45)]">
                <Image src={sc.src} alt="" width={sc.w} height={sc.h} priority={i === 0} sizes="(min-width:1024px) 300px, 60vw" className="h-auto w-full rounded-[20px]" />
              </div>
              <AnimatePresence>
                {isFront && (
                  <motion.figcaption
                    initial={{ opacity: 0, y: 10, scale: 0.9 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 6 }}
                    transition={{ delay: 0.25 }}
                    className="absolute -bottom-4 left-1/2 flex -translate-x-1/2 items-center gap-1.5 whitespace-nowrap rounded-full bg-teal px-3.5 py-1.5 text-[13px] font-bold text-white shadow-lift"
                  >
                    <Sparkles className="size-3.5 text-sun" />
                    {tx(s.cap, lang)}
                  </motion.figcaption>
                )}
              </AnimatePresence>
            </motion.figure>
          );
        })}
      </motion.div>
      {/* deck dots */}
      <div className="absolute inset-x-0 bottom-0 flex justify-center gap-1.5">
        {heroDeck.map((s, i) => (
          <span key={s.id} className={`h-1.5 rounded-full transition-all duration-500 ${i === front ? "w-6 bg-teal" : "w-1.5 bg-teal/25"}`} />
        ))}
      </div>
      <Leaf className="absolute bottom-[12%] left-[2%] w-8 -rotate-45 text-teal/50 animate-sway" />
      <Leaf className="absolute right-[3%] top-[6%] w-6 rotate-12 text-coral/50 animate-float" />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Section banners                                                     */
/* ------------------------------------------------------------------ */

const banners: Record<"guides" | "helpers" | "checklists" | "care", { scene: SceneId; line: Bi; words: Bi[]; tone: string; flip?: boolean }> = {
  guides: {
    scene: "library",
    line: b("প্রতিটি গাইড সহজ ভাষায়, ধাপে ধাপে —", "Every guide in plain words, step by step —"),
    words: [b("পড়ুন", "read"), b("সেভ করুন", "save"), b("প্রিন্ট করুন", "print")],
    tone: "from-sun/50 via-cream-2 to-white",
  },
  helpers: {
    scene: "walk",
    line: b("পাশে থাকা মানে —", "Being there means —"),
    words: [b("মন দিয়ে শোনা", "listening"), b("বিশ্বাস করা", "believing"), b("দোষ না দেওয়া", "not blaming")],
    tone: "from-peach via-cream-2 to-white",
    flip: true,
  },
  checklists: {
    scene: "writing",
    line: b("এক এক করে টিক দিন —", "Tick them off one by one —"),
    words: [b("নিজের গতিতে", "at your pace"), b("শান্তভাবে", "calmly"), b("গুছিয়ে", "in order")],
    tone: "from-mint via-cream-2 to-white",
  },
  care: {
    scene: "meadow",
    line: b("একটু থামুন। নিজের জন্য —", "Pause for a moment. For yourself —"),
    words: [b("শ্বাস নিন", "breathe"), b("বিশ্রাম নিন", "rest"), b("আবার শুরু করুন", "begin again")],
    tone: "from-sage via-cream-2 to-white",
    flip: true,
  },
};

/** Illustrated banner with a 3D tilt-on-hover picture and animated text. */
export function SceneBanner({ kind }: { kind: keyof typeof banners }) {
  const lang = useLang();
  const reduce = useReducedMotionSafe();
  const bn = banners[kind];
  const sc = scenes[bn.scene];
  const ref = useRef<HTMLDivElement>(null);
  const px = useMotionValue(0);
  const py = useMotionValue(0);
  const rotY = useSpring(useTransform(px, [-1, 1], [-9, 9]), { stiffness: 120, damping: 16 });
  const rotX = useSpring(useTransform(py, [-1, 1], [7, -7]), { stiffness: 120, damping: 16 });
  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    if (reduce || e.pointerType !== "mouse" || !ref.current) return;
    const r = ref.current.getBoundingClientRect();
    px.set(((e.clientX - r.left) / r.width) * 2 - 1);
    py.set(((e.clientY - r.top) / r.height) * 2 - 1);
  };

  return (
    <motion.div
      initial={reduce ? false : { opacity: 0, y: 30 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "0px 0px -80px 0px" }}
      transition={{ duration: 0.6 }}
      className={`relative mt-5 grid items-center gap-5 overflow-hidden rounded-[30px] border border-line bg-linear-to-br p-4 shadow-soft sm:p-5 ${bn.tone} ${bn.flip ? "sm:grid-cols-[1fr_minmax(0,15rem)]" : "sm:grid-cols-[minmax(0,15rem)_1fr]"}`}
    >
      <span aria-hidden="true" className="absolute -right-12 -top-12 size-44 rounded-full bg-white/60 blur-2xl" />
      <div
        ref={ref}
        onPointerMove={onMove}
        onPointerLeave={() => { px.set(0); py.set(0); }}
        className={`relative mx-auto w-full max-w-60 ${bn.flip ? "sm:order-2" : ""}`}
        style={{ perspective: 800 }}
        aria-hidden="true"
      >
        <motion.div
          style={reduce ? undefined : { rotateX: rotX, rotateY: rotY, transformStyle: "preserve-3d" }}
          initial={reduce ? false : { rotateY: bn.flip ? 25 : -25, opacity: 0 }}
          whileInView={{ rotateY: 0, opacity: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
          className="relative"
        >
          <span className={`absolute inset-0 translate-x-2 translate-y-2 rounded-[22px] ${bn.flip ? "bg-coral/25" : "bg-teal/20"}`} />
          <div className="relative overflow-hidden rounded-[22px] bg-white p-1.5 shadow-lift">
            <Image src={sc.src} alt="" width={sc.w} height={sc.h} sizes="240px" className="h-auto max-h-48 w-full rounded-[18px] object-cover" />
          </div>
        </motion.div>
      </div>
      <div className={`relative text-center sm:text-left ${bn.flip ? "sm:order-1 sm:pl-2" : ""}`}>
        <p className="text-[clamp(1.15rem,2.2vw,1.55rem)] font-bold leading-snug text-heading">
          <RevealWords text={tx(bn.line, lang)} inView />
        </p>
        <p className="mt-1 text-[clamp(1.4rem,2.8vw,2rem)] font-bold leading-tight">
          <RotatingWords words={bn.words.map((w) => tx(w, lang))} />
        </p>
      </div>
    </motion.div>
  );
}
