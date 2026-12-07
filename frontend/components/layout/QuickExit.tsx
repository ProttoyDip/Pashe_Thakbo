"use client";

import { LogOut } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect } from "react";
import { quickExit } from "@/lib/quickExit";

export function QuickExitButton({ className = "" }: { className?: string }) {
  const t = useTranslations("quickExit");
  return (
    <button
      type="button"
      onClick={quickExit}
      title={t("hint")}
      className={`inline-flex min-h-11 items-center gap-2 whitespace-nowrap rounded-full border border-danger/25 bg-peach px-3 sm:px-4 text-[15px] font-semibold text-danger shadow-[0_1px_0_rgb(255_255_255/0.7)_inset] transition hover:-translate-y-0.5 hover:bg-coral/25 hover:shadow-soft active:translate-y-0 ${className}`}
    >
      <LogOut className="size-[18px] shrink-0" aria-hidden="true" />
      <span className="hidden sm:inline">{t("label")}</span>
      <span className="sm:hidden">{t("short")}</span>
    </button>
  );
}

/**
 * Esc = quick exit (DESIGN.md §9). Menus and dialogs call `preventDefault()` on their own
 * Escape handling, and typing in a field never triggers it.
 */
export function QuickExitShortcut() {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || e.defaultPrevented || e.repeat) return;
      const el = e.target as HTMLElement | null;
      if (el && (el.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(el.tagName))) return;
      quickExit();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  return null;
}
