"use client";

import { HeartHandshake, User } from "lucide-react";
import { motion } from "motion/react";
import { useTranslations } from "next-intl";
import { useId, useRef, type KeyboardEvent } from "react";
import { helpPaths, type HelpPath } from "@/lib/helpPath";

const icons = { survivor: User, family: HeartHandshake } as const;

/** Accessible two-option radio group (arrow keys move and select; roving tabindex). */
export function PathSwitch({ value, onChange, className = "" }: { value: HelpPath; onChange: (p: HelpPath) => void; className?: string }) {
  const t = useTranslations("howTo");
  const labelId = useId();
  const refs = useRef<(HTMLButtonElement | null)[]>([]);

  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const keys = ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End"];
    if (!keys.includes(e.key)) return;
    e.preventDefault();
    const i = helpPaths.indexOf(value);
    const next =
      e.key === "Home" ? 0 : e.key === "End" ? helpPaths.length - 1 : (i + (e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 1) + helpPaths.length) % helpPaths.length;
    onChange(helpPaths[next]);
    refs.current[next]?.focus();
  };

  return (
    <div className={className}>
      <p id={labelId} className="mb-1.5 text-[12.5px] font-semibold text-muted sm:mb-2 sm:text-[13.5px]">
        {t("switchLabel")}
      </p>
      <div
        role="radiogroup"
        aria-labelledby={labelId}
        onKeyDown={onKey}
        className="inline-flex w-full flex-col gap-1 rounded-[22px] border border-line bg-white p-1.5 shadow-soft sm:w-auto sm:flex-row"
      >
        {helpPaths.map((p, i) => {
          const selected = p === value;
          const Icon = icons[p];
          return (
            <button
              key={p}
              ref={(el) => {
                refs.current[i] = el;
              }}
              type="button"
              role="radio"
              aria-checked={selected}
              tabIndex={selected ? 0 : -1}
              onClick={() => onChange(p)}
              className={`relative flex min-h-10 items-center justify-center gap-2 rounded-2xl px-3.5 text-[13.5px] sm:min-h-11 sm:text-[14.5px] font-semibold transition-colors duration-150 sm:justify-start ${
                selected ? "text-white" : "text-teal hover:bg-sage"
              }`}
            >
              {selected && (
                <motion.span
                  layoutId="help-path-pill"
                  aria-hidden="true"
                  className="absolute inset-0 rounded-2xl bg-teal shadow-[0_8px_18px_-10px_rgb(23_111_101/0.9)]"
                  transition={{ type: "spring", stiffness: 420, damping: 34 }}
                />
              )}
              <Icon className="relative size-4.5 shrink-0" aria-hidden="true" />
              <span className="relative">{t(`paths.${p}`)}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
