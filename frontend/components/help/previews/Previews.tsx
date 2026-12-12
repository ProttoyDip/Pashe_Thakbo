"use client";

/**
 * Mini UI previews for the five river steps. They are decorative demonstrations only:
 * tapping changes their look, but nothing is submitted, stored or sent anywhere.
 */

import { BadgeCheck, CalendarCheck, Check, CheckCheck, Info } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState, type ReactNode } from "react";
import { CrisisScreen, bi } from "@/components/agent/ui";
import type { HelpPath } from "@/lib/helpPath";

function Shell({ children, label }: { children: ReactNode; label?: string }) {
  return (
    <div role="group" className="flex flex-col justify-center rounded-2xl border border-line bg-sage/70 p-2.5 sm:p-3 lg:min-h-32" aria-label={label}>
      {children}
    </div>
  );
}

function Hint({ children }: { children: ReactNode }) {
  return <p className="mt-2 text-[12px] leading-snug text-muted">{children}</p>;
}

export function SafetyChips({ path }: { path: HelpPath }) {
  const t = useTranslations("howTo");
  const [pick, setPick] = useState<"yes" | "no" | "notSure" | null>(null);
  const opts = ["yes", "no", "notSure"] as const;
  return (
    <Shell>
      <p className="text-[13px] font-semibold text-heading">{t(`preview.safetyQ.${path}`)}</p>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {opts.map((o) => (
          <button
            key={o}
            type="button"
            aria-pressed={pick === o}
            onClick={() => setPick(o)}
            className={`rounded-full border px-3 py-1 text-[13px] font-semibold transition-colors duration-150 ${
              pick === o ? "border-teal bg-teal text-white" : "border-line bg-white text-teal hover:border-teal/50"
            }`}
          >
            {t(`preview.${o}`)}
          </button>
        ))}
      </div>
      <Hint>{pick === "no" ? t("preview.safetyNo") : pick === "notSure" ? t("preview.safetyNotSure") : pick === "yes" ? t("preview.safetyYes") : " "}</Hint>
      {/* "No" in the demo shows the real crisis screen with real call buttons, exactly as in the chat. */}
      {pick === "no" && (
        <CrisisScreen
          danger={{ type: "danger", kind: "danger", message: bi("আপনি নিরাপদ নন বললেন। এখনই নিচের যেকোনো নম্বরে ফোন করুন।", "You said you are not safe. Call one of the numbers below now."), services: [] }}
          onClose={() => setPick(null)}
        />
      )}
    </Shell>
  );
}

export function ChatBubble({ path }: { path: HelpPath }) {
  const t = useTranslations("howTo");
  const [tapped, setTapped] = useState(false);
  return (
    <Shell>
      <p className="text-[10.5px] font-semibold uppercase tracking-wide text-muted">{t("preview.fictional")}</p>
      <button
        type="button"
        onClick={() => setTapped(true)}
        className="ml-auto mt-1.5 flex max-w-full items-end gap-1.5 rounded-2xl rounded-br-md bg-teal px-3 py-2 text-left text-[13.5px] leading-snug text-white transition-transform duration-150 hover:-translate-y-0.5"
      >
        <span>{t(`preview.chat.${path}`)}</span>
        {tapped && <CheckCheck className="size-3.5 shrink-0 text-sun" aria-hidden="true" />}
      </button>
      <Hint>{tapped ? t("preview.chatTap") : " "}</Hint>
    </Shell>
  );
}

export function ConfirmCard({ path }: { path: HelpPath }) {
  const t = useTranslations("howTo");
  const [answer, setAnswer] = useState<"yes" | "no" | null>(null);
  return (
    <Shell>
      <div className="rounded-xl bg-white px-3 py-2.5 shadow-[0_1px_2px_rgb(0_0_0/0.05)]">
        <p className="text-[13px] leading-snug text-ink">{t(`preview.confirm.${path}`)}</p>
        <div className="mt-2 flex gap-1.5">
          {(["yes", "no"] as const).map((a) => (
            <button
              key={a}
              type="button"
              aria-pressed={answer === a}
              onClick={() => setAnswer(a)}
              className={`inline-flex items-center gap-1 rounded-full border px-3 py-1 text-[12.5px] font-semibold transition-colors duration-150 ${
                answer === a ? "border-teal bg-teal text-white" : "border-line bg-white text-teal hover:border-teal/50"
              }`}
            >
              {answer === a && <Check className="size-3" aria-hidden="true" />}
              {a === "yes" ? t("preview.confirmYes") : t("preview.confirmNo")}
            </button>
          ))}
        </div>
      </div>
      <Hint>{answer === "yes" ? t("preview.confirmedYes") : answer === "no" ? t("preview.confirmedNo") : " "}</Hint>
    </Shell>
  );
}

export function PlanCard({ path }: { path: HelpPath }) {
  const t = useTranslations("howTo");
  const [open, setOpen] = useState(false);
  return (
    <Shell>
      <div className="rounded-xl bg-white px-3 py-2.5 shadow-[0_1px_2px_rgb(0_0_0/0.05)]">
        <p className="text-[10.5px] font-semibold uppercase tracking-wide text-muted">{t("preview.planLabel")}</p>
        <p className="mt-1 text-[13px] font-semibold leading-snug text-heading">{t(`preview.planNext.${path}`)}</p>
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
          className="mt-2 flex flex-wrap gap-1.5 text-left"
        >
          <span className="inline-flex items-center gap-1 rounded-full bg-mint px-2.5 py-0.5 text-[12px] font-semibold text-teal">
            <BadgeCheck className="size-3.5" aria-hidden="true" />
            {t("preview.sourceChip")}
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-sun/70 px-2.5 py-0.5 text-[12px] font-semibold text-teal-dark">
            <CalendarCheck className="size-3.5" aria-hidden="true" />
            {t("preview.dateChip")}
          </span>
        </button>
      </div>
      {/* We never invent a source or date: the preview only explains where they will appear. */}
      <Hint>{open ? t("preview.sourceReveal") : " "}</Hint>
    </Shell>
  );
}

export function ServiceChips() {
  const t = useTranslations("howTo");
  const services = t.raw("preview.services") as string[];
  const [active, setActive] = useState<number | null>(null);
  return (
    <Shell>
      <div className="flex flex-wrap gap-1.5">
        {services.map((s, i) => (
          <button
            key={s}
            type="button"
            aria-pressed={active === i}
            onClick={() => setActive(i)}
            onMouseEnter={() => setActive(i)}
            className={`rounded-xl border px-3 py-1.5 text-[13px] font-semibold transition-all duration-150 ${
              active === i ? "-translate-y-0.5 border-teal bg-white text-teal shadow-soft" : "border-line bg-white/80 text-ink"
            }`}
          >
            {s}
          </button>
        ))}
      </div>
      <p className="mt-2 flex items-start gap-1 text-[12px] leading-snug text-muted">
        <Info className="mt-px size-3 shrink-0" aria-hidden="true" />
        {t("preview.servicesNote")}
      </p>
    </Shell>
  );
}

export function StepPreview({ index, path }: { index: number; path: HelpPath }) {
  switch (index) {
    case 0:
      return <SafetyChips path={path} />;
    case 1:
      return <ChatBubble path={path} />;
    case 2:
      return <ConfirmCard path={path} />;
    case 3:
      return <PlanCard path={path} />;
    default:
      return <ServiceChips />;
  }
}
