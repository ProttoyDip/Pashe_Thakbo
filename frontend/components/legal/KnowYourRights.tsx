"use client";

import { ArrowRight, Footprints, Users, X } from "lucide-react";
import { AnimatePresence } from "motion/react";
import { motion } from "@/lib/reveal";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { isPublishable, shownStatus, type LegalEntry } from "@/lib/legal/types";
import { rightIcons, rightIds, type RightId } from "@/lib/legal/topics";
import { routes } from "@/lib/routes";
import { lockScroll } from "@/lib/smoothScroll";
import {
  ReviewNotice,
  SectionHeading,
  SourceChips,
  StatusBadge,
  icons,
  useLang,
} from "./shared";

const toolsFor: Record<RightId, (keyof typeof routes)[]> = {
  privacy: ["evidence", "help"],
  assistance: ["help", "resources"],
  evidence: ["evidence"],
  legalaid: ["resources"],
  child: ["emergency", "takedown"],
  complaint: ["help", "evidence"],
};

function Panel({
  id,
  entry,
  onClose,
}: {
  id: RightId;
  entry?: LegalEntry;
  onClose: () => void;
}) {
  const t = useTranslations("legalPage");
  const lang = useLang();
  const ref = useRef<HTMLDivElement>(null);
  const Icon = icons[rightIcons[id]];
  const ok = entry && isPublishable(entry);

  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    lockScroll(true);
    ref.current?.focus();
    return () => {
      lockScroll(false);
      opener?.focus?.();
    };
  }, []);

  const onKey = (e: KeyboardEvent) => {
    if (e.key === "Escape") {
      e.preventDefault(); // close only — never triggers quick exit
      onClose();
    }
  };

  const block = (label: string, text?: string | null) =>
    text ? (
      <div className="mt-4">
        <p className="text-[13px] font-semibold text-muted">{label}</p>
        <p className="mt-1 text-[15px] leading-relaxed text-ink">{text}</p>
      </div>
    ) : null;

  return (
    <div className="fixed inset-0 z-60" onKeyDown={onKey} data-lenis-prevent>
      <motion.div
        className="absolute inset-0 bg-teal-dark/40 backdrop-blur-sm"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        aria-hidden="true"
      />
      <motion.div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby={`right-${id}`}
        tabIndex={-1}
        initial={{ x: "100%" }}
        animate={{ x: 0 }}
        exit={{ x: "100%", transition: { duration: 0.25, ease: "easeIn" } }}
        transition={{ type: "spring", stiffness: 300, damping: 34 }}
        className="absolute inset-y-0 right-0 flex w-full max-w-md flex-col overflow-y-auto bg-cream shadow-lift outline-none"
      >
        <div className="flex items-start justify-between gap-3 border-b border-line bg-white p-5">
          <div className="flex items-center gap-3">
            <span className="grid size-11 place-items-center rounded-2xl bg-teal text-white">
              <Icon className="size-5" aria-hidden="true" />
            </span>
            <h3
              id={`right-${id}`}
              className="text-[19px] font-bold text-heading"
            >
              {t(`rights.items.${id}.title`)}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t("rights.panel.close")}
            className="grid size-10 shrink-0 place-items-center rounded-full border border-line text-teal hover:bg-sage"
          >
            <X className="size-5" aria-hidden="true" />
          </button>
        </div>
        <div className="flex-1 p-5">
          <StatusBadge status={shownStatus(entry)} />
          {ok && entry ? (
            <>
              {block(t("rights.panel.what"), entry.claim[lang])}
              {block(t("rights.panel.who"), entry.appliesTo?.[lang])}
              {block(t("rights.panel.steps"), entry.steps?.[lang])}
              <SourceChips item={entry} />
            </>
          ) : (
            <div className="mt-4 space-y-3">
              <ReviewNotice>
                {entry?.status === "outdated"
                  ? t("outdatedNotice")
                  : t("reviewNotice")}
              </ReviewNotice>
              <p className="text-[14px] leading-relaxed text-muted">
                {t("rights.panel.notEstablished")}
              </p>
            </div>
          )}
          <p className="mt-6 text-[13.5px] font-semibold text-muted">
            {t("topics.tools")}
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            {toolsFor[id].map((r) => (
              <Link
                key={r}
                href={routes[r]}
                className="group inline-flex items-center gap-1.5 rounded-full border border-teal/30 bg-white px-3.5 py-1.5 text-[13.5px] font-semibold text-teal hover:bg-sage"
              >
                {r === "resources"
                  ? t("aid.title")
                  : t(
                      `tools.${r as "evidence" | "takedown" | "help" | "emergency"}`,
                    )}
                <ArrowRight
                  className="size-3.5 transition-transform group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </Link>
            ))}
          </div>
        </div>
      </motion.div>
    </div>
  );
}

/** Six coloured columns; the active one widens to show its details (vertical accordion on mobile). */
const panelTones = [
  "from-[#176f65] to-[#164b49] text-white",
  "from-[#fcede5] to-[#f28e76] text-teal-dark",
  "from-[#f7e5ae] to-[#fcede5] text-teal-dark",
  "from-[#dcece5] to-[#e8f1ec] text-teal-dark",
  "from-[#ffffff] to-[#fcede5] text-teal-dark",
  "from-[#164b49] to-[#176f65] text-white",
];

export function KnowYourRights({ entries }: { entries: LegalEntry[] }) {
  const t = useTranslations("legalPage");
  const [open, setOpen] = useState<RightId | null>(null);
  const lang = useLang();
  const [active, setActive] = useState<RightId>("privacy");
  const entryFor = (id: RightId) =>
    entries.find((e) => e.rightId === id && e.status !== "missing_source");

  return (
    <section
      aria-labelledby="rights-title"
      className="mx-auto max-w-384 px-4 pt-14 sm:px-6 lg:px-10 lg:pt-20 xl:px-18"
    >
      <SectionHeading
        id="rights-title"
        title={t("rights.title")}
        subtitle={t("rights.subtitle")}
        center
      />
      <p className="mt-2 text-center text-[13px] font-medium text-coral">
        {t("rights.hint")}
      </p>

      <ul className="mt-8 flex flex-col gap-3 lg:h-88 lg:flex-row">
        {rightIds.map((id, i) => {
          const Icon = icons[rightIcons[id]];
          const e = entryFor(id);
          const isActive = active === id;
          return (
            <motion.li
              key={id}
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "0px 0px -60px 0px" }}
              transition={{
                duration: 0.55,
                delay: i * 0.07,
                ease: [0.22, 1, 0.36, 1],
              }}
              onMouseEnter={() => setActive(id)}
              className={`relative overflow-hidden rounded-3xl bg-linear-to-br shadow-soft transition-[flex-grow,box-shadow] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] lg:min-w-0 lg:basis-0 ${panelTones[i]} ${isActive ? "lg:grow-4 shadow-lift" : "lg:grow"}`}
            >
              {/* big faded icon watermark */}
              <Icon
                aria-hidden="true"
                className={`pointer-events-none absolute -bottom-6 -right-6 size-40 opacity-10 transition-transform duration-700 ${isActive ? "rotate-0 scale-100" : "rotate-12 scale-75"}`}
              />
              <button
                type="button"
                aria-expanded={isActive}
                onClick={() => (isActive ? setOpen(id) : setActive(id))}
                onFocus={() => setActive(id)}
                className="relative flex h-full w-full flex-col p-5 text-left"
              >
                <div className="flex items-center gap-3 lg:flex-col lg:items-start">
                  <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-white/90 text-teal shadow-soft">
                    <Icon
                      className="size-6"
                      strokeWidth={1.8}
                      aria-hidden="true"
                    />
                  </span>
                  <h3
                    className={`text-[17px] font-bold leading-snug transition-opacity duration-300 ${isActive ? "" : "lg:line-clamp-3 lg:text-[15px]"}`}
                  >
                    {t(`rights.items.${id}.title`)}
                  </h3>
                </div>
                <AnimatePresence initial={false}>
                  {isActive && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.35, delay: 0.1 }}
                      className="overflow-hidden"
                    >
                      <div className="pt-3">
                        <p className="mb-3 max-w-md text-[14.5px] leading-relaxed opacity-90">
                          {t(`rights.items.${id}.desc`)}
                        </p>
                        {/* quick facts — only from a sourced library entry */}
                        {e && isPublishable(e) && (e.appliesTo || e.steps) && (
                          <div className="mb-4 grid gap-2 sm:grid-cols-2">
                            {[
                              {
                                Ico: Users,
                                label: t("rights.panel.who"),
                                text: e.appliesTo?.[lang],
                              },
                              {
                                Ico: Footprints,
                                label: t("rights.panel.steps"),
                                text: e.steps?.[lang],
                              },
                            ]
                              .filter((x) => x.text)
                              .map(({ Ico, label, text }) => (
                                <div
                                  key={label}
                                  className="rounded-2xl bg-white/15 p-3 ring-1 ring-current/15 backdrop-blur-sm"
                                >
                                  <p className="flex items-center gap-1.5 text-[12.5px] font-bold uppercase tracking-wide opacity-80">
                                    <Ico
                                      className="size-3.5"
                                      aria-hidden="true"
                                    />
                                    {label}
                                  </p>
                                  <p className="mt-1 text-[13.5px] leading-snug">
                                    {text}
                                  </p>
                                </div>
                              ))}
                          </div>
                        )}
                        <div className="flex flex-wrap items-center gap-3">
                          <span className="rounded-full bg-white/90 p-0.5 inline-flex">
                            <StatusBadge status={shownStatus(e)} />
                          </span>
                          <span
                            role="link"
                            tabIndex={-1}
                            onClick={(ev) => {
                              ev.stopPropagation();
                              setOpen(id);
                            }}
                            className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-[14px] font-semibold text-teal shadow-soft transition-transform hover:translate-x-1"
                          >
                            {t("rights.more")}
                            <ArrowRight className="size-4" aria-hidden="true" />
                          </span>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </button>
            </motion.li>
          );
        })}
      </ul>
      <AnimatePresence>
        {open && (
          <Panel
            id={open}
            entry={entryFor(open)}
            onClose={() => setOpen(null)}
          />
        )}
      </AnimatePresence>
    </section>
  );
}
