"use client";

import { Check, Copy, ExternalLink, Loader2, LogOut, Phone } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useLang, type Lang } from "@/components/legal/shared";
import { ApiRefusal, type Bi, type Danger, type Service } from "@/lib/api/client";
import { emergencyContacts } from "@/lib/emergency";
import { quickExit } from "@/lib/quickExit";
import { digits } from "@/lib/i18n/digits";

export { useLang };
export type { Lang };
export const tx = (b: Bi | null | undefined, lang: Lang) => (b ? b[lang] : "");
export const bi = (bn: string, en: string): Bi => ({ bn, en });

export function useT() {
  const lang = useLang();
  return (b: Bi) => b[lang];
}

const telOf = (phone: string) => phone.replace(/[^\d+]/g, "");

/** Call buttons for the numbers a response carried; the app's own verified list when it carried none. */
export function CallList({ services, big = false }: { services: Service[]; big?: boolean }) {
  const lang = useLang();
  const t = useT();
  const tn = useTranslations("emergencyNumbers");
  const lines = services.filter((s) => s.phone).map((s) => ({ key: s.id, label: tx(s.name, lang), display: s.phone!, tel: telOf(s.phone!) }));
  const shown = lines.length ? lines : emergencyContacts.map((c) => ({ key: c.id, label: tn(c.id), display: c.display, tel: c.tel }));
  // Every service the response carried is shown: one with only a website (e.g. Kaan Pete Roi) as a link row.
  const web = services.filter((s) => !s.phone && s.website);
  return (
    <ul className="mt-3 flex flex-col gap-2">
      {web.map((s) => (
        <li key={s.id} className="order-last">
          <a href={s.website!} target="_blank" rel="noopener noreferrer" className="flex min-h-14 items-center gap-3 rounded-2xl border-2 border-line bg-white px-4 py-2 text-heading">
            <ExternalLink className="size-5 shrink-0" aria-hidden="true" />
            <span className="min-w-0 flex-1 text-[16px] font-semibold">{tx(s.name, lang)}</span>
            <span className="text-[14px] font-bold">{t(bi("খুলুন", "Open"))}</span>
          </a>
        </li>
      ))}
      {shown.map((l, i) => (
        <li key={l.key}>
          <a
            href={`tel:${l.tel}`}
            className={`flex min-h-14 items-center gap-3 rounded-2xl border-2 px-4 py-2 ${big && i === 0 ? "border-danger bg-danger text-white" : "border-line bg-white text-heading"}`}
          >
            <Phone className="size-5 shrink-0" aria-hidden="true" />
            <span className="min-w-0 flex-1">
              <span className={`block font-bold leading-none tracking-wide ${big ? "text-[22px]" : "text-[18px]"}`}>{digits(l.display, lang)}</span>
              {l.label && <span className={`mt-1 block text-[14px] ${big && i === 0 ? "text-white/90" : "text-muted"}`}>{l.label}</span>}
            </span>
            <span className="text-[14px] font-bold">{t(bi("কল করুন", "Call"))}</span>
          </a>
        </li>
      ))}
    </ul>
  );
}

export function QuickExitBig() {
  const t = useT();
  return (
    <button type="button" onClick={quickExit} className="inline-flex min-h-12 items-center gap-2 rounded-full border border-danger/30 bg-peach px-5 text-[16px] font-semibold text-danger">
      <LogOut className="size-5" aria-hidden="true" />
      {t(bi("দ্রুত বের হন", "Quick exit"))}
    </button>
  );
}

/**
 * The crisis screen. It covers everything: when a response carries `danger`, only this is shown
 * (its message, its numbers, quick exit) and nothing else from that response.
 */
export function CrisisScreen({ danger, onClose }: { danger: Danger; onClose?: () => void }) {
  const lang = useLang();
  const t = useT();
  const ref = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    ref.current?.focus();
  }, []);
  return (
    <div role="alertdialog" aria-modal="true" aria-labelledby="crisis-h" data-crisis="" className="fixed inset-0 z-[80] overflow-y-auto bg-cream">
      <section className="mx-auto w-full max-w-xl px-4 py-8">
        <h1 id="crisis-h" ref={ref} tabIndex={-1} className="text-[26px] font-bold leading-tight text-heading outline-none">
          {t(bi("আপনি একা নন। এখনই সাহায্য নিন।", "You are not alone. Get help now."))}
        </h1>
        <p className="mt-3 text-[17px] leading-relaxed text-ink">{tx(danger.message, lang)}</p>
        <CallList services={danger.services} big />
        <p className="mt-4 rounded-2xl bg-white p-3 text-[14px] leading-relaxed text-muted">
          {t(bi("নম্বরে চাপ দিলে আপনার ফোনের ডায়ালার খুলবে। আমরা নিজে থেকে কাউকে কল বা মেসেজ করি না।", "Tapping a number opens your phone's dialler. We never call or message anyone for you."))}
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <QuickExitBig />
          {onClose && (
            <button type="button" onClick={onClose} className="min-h-12 rounded-full bg-teal px-5 text-[15px] font-bold text-white">
              {t(bi("আমি এখন নিরাপদ", "I am safe now"))}
            </button>
          )}
        </div>
      </section>
    </div>
  );
}

/** A refusal (429, 413, 422, 503, 404, offline): its message and its numbers, never a blank error. */
export function Refusal({ error }: { error: unknown }) {
  const lang = useLang();
  const r = error instanceof ApiRefusal ? error : null;
  const text = r ? tx(r.text, lang) : lang === "bn" ? "কিছু একটা ঠিকমতো হয়নি। আবার চেষ্টা করুন।" : "Something went wrong. Please try again.";
  return (
    <div role="alert" className="mt-4 rounded-2xl border border-coral/40 bg-peach/60 p-4">
      <p className="text-[16px] leading-relaxed text-heading">{text}</p>
      <CallList services={r?.services ?? []} />
    </div>
  );
}

export function Busy({ children }: { children: ReactNode }) {
  return (
    <p role="status" className="mt-4 flex items-center gap-2 text-[15px] text-muted">
      <Loader2 className="size-4 animate-spin motion-reduce:animate-none" aria-hidden="true" />
      {children}
    </p>
  );
}

export function CopyButton({ text, label }: { text: string; label: Bi }) {
  const t = useT();
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      onClick={() => navigator.clipboard?.writeText(text).then(() => setDone(true), () => setDone(false))}
      className="inline-flex min-h-11 items-center gap-2 rounded-full border border-line bg-white px-4 text-[15px] font-semibold text-heading"
    >
      {done ? <Check className="size-4" aria-hidden="true" /> : <Copy className="size-4" aria-hidden="true" />}
      {done ? t(bi("কপি হয়েছে", "Copied")) : t(label)}
    </button>
  );
}

export function Page({ title, intro, children }: { title: Bi; intro?: Bi; children: ReactNode }) {
  const t = useT();
  return (
    <section className="mx-auto w-full max-w-2xl px-4 py-6 sm:py-10">
      <h1 className="text-[clamp(1.5rem,5vw,2.1rem)] font-bold leading-tight text-heading">{t(title)}</h1>
      {intro && <p className="mt-2 text-[16px] leading-relaxed text-muted">{t(intro)}</p>}
      {children}
    </section>
  );
}

/**
 * A SHA-256 value: screen readers hear one label and the value once (not 64 separate letters);
 * the visible letters are aria-hidden. `short` shows the first 16 characters.
 */
export function Hash({ value, short = false, className = "" }: { value: string; short?: boolean; className?: string }) {
  const lang = useLang();
  return (
    <span role="group" aria-label={lang === "bn" ? "ডিজিটাল ছাপ (SHA-256)" : "Fingerprint (SHA-256)"} className={`break-all font-mono ${className}`}>
      <span className="sr-only">{value}</span>
      <span aria-hidden="true">{short ? `${value.slice(0, 16)}…` : value}</span>
    </span>
  );
}

export const btn = "inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-teal px-5 text-[16px] font-bold text-white disabled:opacity-50";
export const btnGhost = "inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-line bg-white px-4 text-[15px] font-semibold text-heading disabled:opacity-50";
export const card = "mt-4 rounded-2xl border border-line bg-white p-4";
export const field = "mt-1 block min-h-11 w-full rounded-xl border border-line bg-white px-3 py-2 text-[16px] text-ink";

/** "Confirm with a lawyer / not yet verified" badge for needs_human_review rows. */
export function ReviewBadge({ status }: { status?: string | null }) {
  if (status !== "needs_human_review") return null;
  return (
    <span className="mt-2 block w-fit rounded-full bg-sun/40 px-3 py-1 text-[13px] font-semibold text-heading">
      আইনজীবীর সাথে নিশ্চিত করুন / Confirm with a lawyer
    </span>
  );
}

/** A source link, or plain "not yet verified" text (no anchor) when the library has no verified URL. */
export function SourceLink({ url, label, checkedOn }: { url?: string | null; label?: string | null; checkedOn?: string | null }) {
  if (!url) return <span className="text-[14px] text-muted">লিংক এখনো যাচাই হয়নি / link not yet verified</span>;
  return (
    <span className="text-[14px] text-muted">
      <a href={url} target="_blank" rel="noopener noreferrer" className="font-semibold text-teal underline underline-offset-4">
        {label || url}
      </a>
      {checkedOn ? ` · ${checkedOn}` : ""}
    </span>
  );
}
