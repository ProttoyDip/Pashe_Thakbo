import Image from "next/image";
import mark from "@/public/brand/logo-mark-256.webp";

type LogoMarkProps = { className?: string; preload?: boolean };

/**
 * Pashe Thakbo emblem: two friends side by side, watching the sun come up, held by leaves
 * and a green wave. Transparent background. Decorative — always pair it with a text label.
 * The full lockup with the wordmark is at /brand/logo-full.(webp|png).
 */
export function LogoMark({ className = "", preload }: LogoMarkProps) {
  return (
    <Image
      src={mark}
      alt=""
      aria-hidden="true"
      preload={preload}
      sizes="64px"
      className={`h-auto select-none ${className}`}
      draggable={false}
    />
  );
}
