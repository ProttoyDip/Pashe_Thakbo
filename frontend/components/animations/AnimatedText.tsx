"use client";

import { AnimatePresence } from "motion/react";
import { motion } from "@/lib/reveal";
import { useEffect, useState } from "react";
import { useReducedMotionSafe } from "@/hooks/useReducedMotionSafe";
import { headingDelay } from "@/lib/motion/rules";

type HeadingTag = "h1" | "h2" | "h3";
type AnimatedHeadingProps = {
  as?: HeadingTag;
  text: string;
  id?: string;
  className?: string;
  /** Wait before the first word, in ms (capped at 300 ms, the reveal cap). */
  delay?: number;
  /** Plain, always-visible text, like an h1: never animates (for headings on screen at load). */
  immediate?: boolean;
};

/**
 * Word-by-word rise (opacity/translate, 300 ms, once). Splits on spaces only, so Bangla conjuncts are never broken,
 * and the real spaces stay in the DOM so screen readers read the heading normally.
 */
export function AnimatedHeading({ as = "h2", text, id, className, delay = 0, immediate }: AnimatedHeadingProps) {
  // h1s and on-mount headings never animate (UI review item 3): plain, always-visible text.
  if (as === "h1" || immediate) {
    const Plain = as;
    return (
      <Plain id={id} className={className}>
        {text}
      </Plain>
    );
  }
  const Tag = motion[as];
  const words = text.split(" ");
  const trigger = { whileInView: "show" };
  return (
    <Tag
      id={id}
      className={className}
      initial="hidden"
      {...trigger}
      transition={{ staggerChildren: 0.03, delayChildren: headingDelay(delay) }}
    >
      {words.map((w, i) => (
        <span key={`${w}-${i}`}>
          <span className="inline-block overflow-hidden pb-[0.12em] align-bottom">
            <motion.span
              className="inline-block"
              variants={{
                hidden: { y: "40%", opacity: 0 },
                show: { y: "0%", opacity: 1, transition: { duration: 0.3, ease: [0.22, 1, 0.36, 1] } },
              }}
            >
              {w}
            </motion.span>
          </span>
          {i < words.length - 1 ? " " : null}
        </span>
      ))}
    </Tag>
  );
}

/**
 * Cycles through phrases inside a fixed-size slot: every phrase is rendered invisibly in the
 * same grid cell so the slot is always as wide as the longest one (no layout jump, no clipping).
 * Holds on the first phrase under reduced motion.
 */
export function RotatingWords({ words, interval = 2600, className = "" }: { words: string[]; interval?: number; className?: string }) {
  const reduce = useReducedMotionSafe();
  const [i, setI] = useState(0);
  useEffect(() => {
    if (reduce || words.length < 2) return;
    const id = setInterval(() => setI((v) => (v + 1) % words.length), interval);
    return () => clearInterval(id);
  }, [reduce, words.length, interval]);

  return (
    <span className={`relative inline-grid items-center overflow-hidden ${className}`}>
      <span className="sr-only">{words.join(", ")}</span>
      {/* invisible sizers: reserve the width/height of the longest phrase */}
      {words.map((w) => (
        <span key={`sizer-${w}`} aria-hidden="true" className="invisible col-start-1 row-start-1 whitespace-nowrap">
          {w}
        </span>
      ))}
      <AnimatePresence initial={false}>
        <motion.span
          key={words[i]}
          aria-hidden="true"
          className="col-start-1 row-start-1 whitespace-nowrap text-center"
          initial={{ y: "110%", opacity: 0 }}
          animate={{ y: "0%", opacity: 1 }}
          exit={{ y: "-110%", opacity: 0 }}
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        >
          {words[i]}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

/** Slow, endless band of phrases. Pauses on hover/focus; the duplicate copy is hidden from screen readers. */
export function Marquee({ items, reverse = false, tone = "light" }: { items: string[]; reverse?: boolean; tone?: "light" | "dark" }) {
  const dark = tone === "dark";
  const row = (hidden: boolean) => (
    <ul aria-hidden={hidden || undefined} className="flex shrink-0 items-center gap-5 pr-5">
      {items.map((t, i) => (
        <li key={i} className="flex items-center gap-5 whitespace-nowrap">
          <span className={`font-hand text-[1.05rem] leading-none sm:text-[1.2rem] ${dark ? "text-sun" : "text-teal"}`}>{t}</span>
          <svg viewBox="0 0 24 24" className={`size-3 shrink-0 ${dark ? "text-coral" : "text-coral/80"}`} aria-hidden="true">
            <path d="M12 21c-1-1.2-9-6-9-11.4C3 6.5 5.4 4 8.4 4c1.6 0 2.9.8 3.6 2 .7-1.2 2-2 3.6-2C18.6 4 21 6.5 21 9.6 21 15 13 19.8 12 21Z" fill="currentColor" />
          </svg>
        </li>
      ))}
    </ul>
  );
  return (
    <div
      className={`group relative overflow-hidden py-2.5 sm:py-3 ${dark ? "bg-teal-dark" : "border-y border-line bg-white/60"} [mask-image:linear-gradient(90deg,transparent,#000_8%,#000_92%,transparent)]`}
    >
      <div
        className={`flex w-max animate-marquee group-hover:[animation-play-state:paused] group-focus-within:[animation-play-state:paused] ${reverse ? "[animation-direction:reverse]" : ""}`}
      >
        {row(false)}
        {row(true)}
      </div>
    </div>
  );
}
