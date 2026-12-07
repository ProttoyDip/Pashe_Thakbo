"use client";

import { motion } from "motion/react";
import { useMemo } from "react";
import { useReducedMotionSafe } from "@/hooks/useReducedMotionSafe";
import { fingerprintArcs } from "@/lib/evidence/fingerprint";

const tones = ["#176F65", "#145C55", "#164B49"];

/**
 * Decorative fingerprint drawn from a SHA-256 hash. Arcs draw in only once the hash exists.
 * While generating, a quiet placeholder ring is shown instead.
 */
export function FingerprintArt({ hash, size = 112, tone = "teal", className = "" }: { hash?: string | null; size?: number; tone?: "teal" | "sage" | "warn"; className?: string }) {
  const reduce = useReducedMotionSafe();
  const arcs = useMemo(() => (hash ? fingerprintArcs(hash) : []), [hash]);
  const palette = tone === "sage" ? ["#145C55", "#176F65", "#244B49"] : tone === "warn" ? ["#F28E76", "#244B49", "#F28E76"] : tones;
  return (
    <svg viewBox="0 0 120 120" width={size} height={size} aria-hidden="true" className={className}>
      {!hash ? (
        <g opacity="0.35">
          {[14, 24, 34, 44].map((r) => (
            <circle key={r} cx="60" cy="60" r={r} fill="none" stroke="#9CC9B8" strokeWidth="2" strokeDasharray="6 7" className={reduce ? "" : "animate-[spin_14s_linear_infinite] origin-center"} style={{ transformBox: "fill-box" }} />
          ))}
        </g>
      ) : (
        arcs.map((a, i) => (
          <motion.path
            key={`${hash}-${i}`}
            d={a.d}
            fill="none"
            stroke={palette[a.tone]}
            strokeWidth={a.width}
            strokeLinecap="round"
            initial={reduce ? false : { pathLength: 0, opacity: 0 }}
            animate={{ pathLength: 1, opacity: 1 }}
            transition={{ duration: 0.7, delay: i * 0.05, ease: "easeOut" }}
          />
        ))
      )}
    </svg>
  );
}

/** Decorative fingerprint used in the hero and as a faint page background (fixed demo pattern). */
export function HeroPrint({ className = "", animate = true }: { className?: string; animate?: boolean }) {
  const reduce = useReducedMotionSafe();
  const arcs = useMemo(() => fingerprintArcs("5c2b9e1f7a40d3c86e15b07f92a4c3d18e6f0b25a97d4c31e08f6b2d5a9c7e41"), []);
  return (
    <svg viewBox="0 0 120 120" aria-hidden="true" className={className}>
      {arcs.map((a, i) => (
        <motion.path
          key={i}
          d={a.d}
          fill="none"
          stroke="currentColor"
          strokeWidth={a.width}
          strokeLinecap="round"
          initial={reduce || !animate ? false : { pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 1.4, delay: 0.2 + i * 0.07, ease: "easeInOut" }}
        />
      ))}
    </svg>
  );
}

/** Checkbox whose tick draws in. Native input stays underneath for keyboard and screen readers. */
export function DrawCheck({ checked }: { checked: boolean }) {
  const reduce = useReducedMotionSafe();
  return (
    <span aria-hidden="true" className={`grid size-6 shrink-0 place-items-center rounded-lg border-2 transition-colors duration-300 ${checked ? "border-teal bg-teal" : "border-teal/35 bg-white"}`}>
      <svg viewBox="0 0 16 16" className="size-3.5">
        <motion.path
          d="M3 8.5 6.5 12 13 4.5"
          fill="none"
          stroke="#fff"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={false}
          animate={{ pathLength: checked ? 1 : 0, opacity: checked ? 1 : 0 }}
          transition={{ duration: reduce ? 0 : 0.3, ease: "easeOut" }}
        />
      </svg>
    </span>
  );
}
