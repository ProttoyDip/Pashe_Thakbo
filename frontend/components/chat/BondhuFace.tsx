"use client";

import { useReducedMotionSafe } from "@/hooks/useReducedMotionSafe";
import type { Mood } from "@/lib/chat/types";

/**
 * Bondhu's face — lightweight inline SVG (brand colours only).
 * States: idle (slow blink + breathing), listening (eyes toward the conversation), typing (eyes
 * toward the input), thinking (eyes up + dots), confirming (one small nod), crisis (completely still).
 * `warm` allows a very soft smile; after a disclosure Bondhu keeps a calm, neutral mouth.
 */
export function BondhuFace({ mood = "idle", warm = false, size = 48, className = "" }: { mood?: Mood; warm?: boolean; size?: number; className?: string }) {
  const reduce = useReducedMotionSafe();
  const still = reduce || mood === "crisis";
  const look = { idle: [0, 0], listening: [-2.5, 0.5], typing: [0, 3], thinking: [2, -3], confirming: [0, 1], crisis: [0, 0] }[mood];
  const eye = { transform: `translate(${look[0]}px, ${look[1]}px)` };
  return (
    <svg
      viewBox="0 0 120 120"
      width={size}
      height={size}
      aria-hidden="true"
      className={`${still ? "" : "bondhu-anim"} ${mood === "confirming" && !still ? "bondhu-nod" : ""} shrink-0 ${className}`}
    >
      <g className="bondhu-body">
        <ellipse cx="60" cy="114" rx="30" ry="4" fill="#164B49" opacity="0.12" />
        {/* sprout */}
        <path d="M60 22 C60 14 63 8 68 4" stroke="#176F65" strokeWidth="3.5" fill="none" strokeLinecap="round" />
        <path d="M68 4 C78 0 86 6 84 13 C76 15 70 11 68 4Z" fill="#9CC9B8" />
        <g className="bondhu-head">
          <path d="M16 70 C16 40 36 20 60 20 C84 20 104 40 104 70 C104 96 86 110 60 110 C34 110 16 96 16 70Z" fill="#164B49" />
          <path d="M27 69 C27 47 42 32 60 32 C78 32 93 47 93 69 C93 88 79 100 60 100 C41 100 27 88 27 69Z" fill="#176F65" />
          {/* eyes */}
          <g className="bondhu-lids">
            <rect x="43" y="55" width="11" height="17" rx="5.5" fill="#fff" />
            <rect x="66" y="55" width="11" height="17" rx="5.5" fill="#fff" />
            <g className="bondhu-eye" style={eye}>
              <circle cx="48.5" cy="62" r="3" fill="#164B49" />
              <circle cx="71.5" cy="62" r="3" fill="#164B49" />
            </g>
          </g>
          {/* cheeks only when warm */}
          {warm && mood !== "crisis" && (
            <>
              <circle cx="37" cy="78" r="5" fill="#F28E76" opacity="0.55" />
              <circle cx="83" cy="78" r="5" fill="#F28E76" opacity="0.55" />
            </>
          )}
          {/* mouth: soft smile only when warm; otherwise calm and neutral */}
          {warm && mood !== "crisis" ? (
            <path d="M53 82 Q60 88 67 82" stroke="#fff" strokeWidth="3.2" fill="none" strokeLinecap="round" />
          ) : (
            <path d="M54 84 Q60 85.5 66 84" stroke="#fff" strokeWidth="3" fill="none" strokeLinecap="round" />
          )}
        </g>
      </g>
    </svg>
  );
}

/** Three calm dots while Bondhu "thinks". Hidden from screen readers (status text is announced instead). */
export function ThinkingDots({ className = "" }: { className?: string }) {
  return (
    <span aria-hidden="true" className={`bondhu-dots inline-flex gap-1 ${className}`}>
      <span className="size-1.5 rounded-full bg-teal" />
      <span className="size-1.5 rounded-full bg-teal" />
      <span className="size-1.5 rounded-full bg-teal" />
    </span>
  );
}
