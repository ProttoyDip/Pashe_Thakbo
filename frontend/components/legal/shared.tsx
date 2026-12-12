"use client";

import {
  BadgeAlert, Baby, BookOpenCheck, BadgeCheck, CalendarCheck, ClipboardList, Clock, Eye, FileText, Fingerprint, HandCoins, HandHeart,
  ImageOff, KeyRound, LockKeyhole, MailWarning, MapPinned, MessageSquareWarning, MessagesSquare, Scale, ScanFace,
  ShieldQuestion, UserCheck, UserX, type LucideIcon,
} from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { isListed, isPublishable, shownStatus, type Bi, type LegalEntry, type VerificationStatus } from "@/lib/legal/types";

export const icons: Record<string, LucideIcon> = {
  HandCoins, ImageOff, ScanFace, UserX, KeyRound, Eye, MessageSquareWarning, MapPinned, MessagesSquare, Fingerprint,
  MailWarning, BadgeAlert, LockKeyhole, HandHeart, FileText, Scale, Baby, ClipboardList,
};

export type Lang = "bn" | "en";
export const pick = (v: string | Bi | null | undefined, lang: Lang) => (v == null ? "" : typeof v === "string" ? v : v[lang]);
export function useLang(): Lang {
  return useLocale() === "en" ? "en" : "bn";
}

export function formatDate(iso: string, lang: Lang) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat(lang === "bn" ? "bn-BD" : "en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Dhaka" }).format(d);
}

/** Consistent section heading used across the Law & Rights page. */
export function SectionHeading({ id, eyebrow, title, subtitle, center }: { id: string; eyebrow?: string; title: string; subtitle?: string; center?: boolean }) {
  return (
    <div className={center ? "mx-auto max-w-3xl text-center" : "max-w-3xl"}>
      {eyebrow && (
        <p className={`flex w-fit items-center gap-2 rounded-full bg-mint px-3 py-1 text-[13.5px] font-semibold text-teal ${center ? "mx-auto" : ""}`}>
          <span className="size-1.5 rounded-full bg-coral" aria-hidden="true" />
          {eyebrow}
        </p>
      )}
      <h2 id={id} className="mt-3 text-[clamp(1.65rem,3vw,2.25rem)] font-bold leading-tight text-heading">
        {title}
      </h2>
      {subtitle && <p className="mt-2 text-[15.5px] leading-relaxed text-muted">{subtitle}</p>}
    </div>
  );
}

const statusStyle: Record<VerificationStatus, { cls: string; Icon: LucideIcon }> = {
  verified: { cls: "bg-mint text-teal border-teal/20", Icon: BadgeCheck },
  general: { cls: "bg-sage text-teal-dark border-teal/20", Icon: BookOpenCheck },
  under_review: { cls: "bg-sun/60 text-teal-dark border-sun", Icon: Clock },
  outdated: { cls: "bg-peach text-teal-dark border-coral/30", Icon: CalendarCheck },
  missing_source: { cls: "bg-white text-muted border-line", Icon: ShieldQuestion },
};

export function StatusBadge({ status }: { status: VerificationStatus }) {
  const t = useTranslations("legalPage");
  const { cls, Icon } = statusStyle[status];
  return (
    <span className={`inline-flex w-fit items-center gap-1 rounded-full border px-2.5 py-0.5 text-[12px] font-semibold ${cls}`}>
      <Icon className="size-3.5" aria-hidden="true" />
      {t(`status.${status}`)}
    </span>
  );
}

/** Source · last checked · reviewed by — rendered only for publishable (verified + sourced + dated) items. */
/** `compact` drops the reviewer chip (the page-level trust panel already states the review status). */
export function SourceChips({ item, compact }: { item: Pick<LegalEntry, "status" | "source" | "checkedOn" | "reviewedBy">; compact?: boolean }) {
  const t = useTranslations("legalPage");
  const lang = useLang();
  if (!isPublishable(item) || !item.source || !item.checkedOn) return null;
  return (
    <div className="mt-3 flex flex-wrap gap-1.5 text-[12px]">
      <a href={item.source.url} target="_blank" rel="noopener noreferrer" className="tap inline-flex items-center gap-1 rounded-full bg-mint px-2.5 py-0.5 font-semibold text-teal underline-offset-2 hover:underline">
        <BadgeCheck className="size-3.5" aria-hidden="true" />
        {t("source")}: {pick(item.source.authority, lang)}
      </a>
      <span className="inline-flex items-center gap-1 rounded-full bg-sun/60 px-2.5 py-0.5 font-semibold text-teal-dark">
        <CalendarCheck className="size-3.5" aria-hidden="true" />
        {t("checked")}: {formatDate(item.checkedOn, lang)}
      </span>
      {item.reviewedBy && !compact && (
        <span className="inline-flex items-center gap-1 rounded-full bg-sage px-2.5 py-0.5 font-semibold text-teal-dark">
          <UserCheck className="size-3.5" aria-hidden="true" />
          {t("reviewedBy")}: {pick(item.reviewedBy, lang)}
        </span>
      )}
    </div>
  );
}

export function ReviewNotice({ children }: { children?: ReactNode }) {
  const t = useTranslations("legalPage");
  return (
    <p className="flex items-start gap-2 rounded-2xl border border-sun bg-sun/35 px-4 py-3 text-[14px] leading-relaxed text-teal-dark">
      <Clock className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
      <span>{children ?? t("reviewNotice")}</span>
    </p>
  );
}

/**
 * Renders one library entry according to its verification state:
 * verified → claim + source chips · under review → notice only · outdated → "not current" notice · missing source → nothing.
 */
export function EntryView({ entry }: { entry: LegalEntry }) {
  const t = useTranslations("legalPage");
  const lang = useLang();
  if (!isListed(entry)) return null;
  return (
    <article className="rounded-2xl border border-line bg-white p-4 shadow-soft">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-[15.5px] font-bold text-heading">{entry.title[lang]}</h3>
        <StatusBadge status={shownStatus(entry)} />
      </div>
      {isPublishable(entry) ? (
        <>
          <p className="mt-2 text-[14.5px] leading-relaxed text-ink">{entry.claim[lang]}</p>
          <SourceChips item={entry} />
        </>
      ) : (
        <div className="mt-2">
          <ReviewNotice>{entry.status === "outdated" ? t("outdatedNotice") : t("reviewNotice")}</ReviewNotice>
        </div>
      )}
    </article>
  );
}
