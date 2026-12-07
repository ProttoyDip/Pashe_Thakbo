"use client";

import { ArrowLeft, Baby, Check, Copy, Ear, FileText, HeartHandshake, Mail, MessageCircleHeart, Phone, ShieldCheck, Siren, SquareArrowOutUpRight, type LucideIcon } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { useLang } from "@/components/resources/shared";
import type { Bi } from "@/lib/legal/types";
import { routes } from "@/lib/routes";

/**
 * Emergency screen. Completely still: no motion library, no transitions, no illustrations.
 * Numbers come only from the central emergency list / verified library; tel: links keep Latin digits.
 * Links work without JavaScript; Quick Exit falls back to a plain link.
 */

export type EmergencyLine = { id: string; tel: string; display: string; label: Bi; desc?: Bi | null; hours?: Bi | null };
export type EmergencyData = {
  primary: EmergencyLine;
  others: EmergencyLine[];
  steps: Bi[];
  noTalk: { email?: string | null; page?: string | null; name: Bi } | null;
  checkedOn?: string | null;
};

const b = (bn: string, en: string): Bi => ({ bn, en });
const copy = {
  title: b("জরুরি সহায়তা", "Emergency help"),
  lead: b("আপনার নিরাপত্তাই সবার আগে।", "Your safety comes first."),
  sub: b("এটা আপনার দোষ নয়। নম্বরে চাপ দিলে ফোনের ডায়ালার খুলবে — আমরা নিজে কাউকে কল বা মেসেজ করি না।", "This is not your fault. Tapping a number opens your phone's dialler — we never call or message anyone."),
  call: b("কল করুন", "Call"),
  copyN: b("নম্বর কপি করুন", "Copy number"),
  copied: b("কপি হয়েছে", "Copied"),
  now: b("এই মুহূর্তে যা করতে পারেন", "What you can do right now"),
  noTalkTitle: b("কথা বলা নিরাপদ না হলে", "If you can't talk"),
  noTalkBody: b("ফোনে কথা বলা নিরাপদ না হলে লিখে যোগাযোগ করা যায়:", "If it isn't safe to speak, you can get in touch in writing:"),
  email: b("ইমেইল", "Email"),
  page: b("অফিসিয়াল ফেসবুক পাতা", "Official Facebook page"),
  more: b("আরও সাহায্য", "More help"),
  evidence: b("প্রমাণ সংরক্ষণ কিট", "Evidence kit"),
  checked: b("নম্বরগুলো যাচাই করা তথ্যসূত্র থেকে নেওয়া · শেষ যাচাই", "Numbers come from verified sources · last checked"),
  exit: b("দ্রুত বের হন", "Quick exit"),
};

const lineIcons: Record<string, LucideIcon> = { "999": Siren, "109": HeartHandshake, "1098": Baby, kpr: Ear, pcsw: ShieldCheck };

const bnDigits = "০১২৩৪৫৬৭৮৯";
const shown = (s: string, lang: "bn" | "en") => (lang === "bn" ? s.replace(/\d/g, (d) => bnDigits[+d]) : s);
/** Screen readers read the number digit by digit. */
const spoken = (s: string, lang: "bn" | "en") => shown(s.replace(/[^\d+]/g, ""), lang).split("").join(" ");

function CopyNumber({ value, lang, dark }: { value: string; lang: "bn" | "en"; dark?: boolean }) {
  const [ok, setOk] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(value);
          setOk(true);
          setTimeout(() => setOk(false), 2000);
        } catch {
          /* clipboard unavailable */
        }
      }}
      aria-label={`${(ok ? copy.copied : copy.copyN)[lang]}: ${spoken(value, lang)}`}
      className={`grid min-h-12 w-11 shrink-0 place-items-center rounded-2xl border focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-heading ${
        dark ? "border-white/40 bg-danger text-white active:bg-danger/80" : "border-teal/40 bg-white text-teal active:bg-sage"
      }`}
    >
      {ok ? <Check className="size-5" aria-hidden="true" /> : <Copy className="size-5" aria-hidden="true" />}
    </button>
  );
}

function Line({ l, lang, primary }: { l: EmergencyLine; lang: "bn" | "en"; primary?: boolean }) {
  const label = l.label[lang];
  return (
    <li className={`flex items-stretch gap-1.5 ${primary ? "sm:col-span-2" : ""}`}>
      <a
        href={`tel:${l.tel}`}
        aria-label={`${copy.call[lang]} ${spoken(l.tel, lang)} — ${label}`}
        className={`flex min-h-22 min-w-0 flex-1 items-center gap-2.5 rounded-2xl px-3 py-2 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-heading ${
          primary ? "bg-danger text-white active:bg-danger/85" : "border-2 border-teal bg-white text-heading active:bg-sage"
        }`}
      >
        <span className={`grid shrink-0 place-items-center rounded-full max-[359px]:hidden ${primary ? "size-11 bg-white/15" : "size-9 bg-mint text-teal"}`}>
          {(() => {
            const Icon = lineIcons[l.id] ?? Phone;
            return <Icon className={primary ? "size-5.5" : "size-4.5"} aria-hidden="true" />;
          })()}
        </span>
        <span className="min-w-0 flex-1">
          <span className={`block whitespace-nowrap font-bold leading-none tabular-nums tracking-wide ${primary ? "text-[clamp(1.9rem,9vw,2.4rem)]" : l.display.length > 6 ? "text-[clamp(1.05rem,5.2vw,1.3rem)] text-teal" : "text-[clamp(1.25rem,5.6vw,1.45rem)] text-teal"}`}>
            {shown(l.display, lang)}
          </span>
          <span className={`mt-1 block text-[13.5px] font-bold leading-snug ${primary ? "" : "text-heading"}`}>{label}</span>
          {l.desc && <span className={`mt-0.5 line-clamp-2 block text-[12px] leading-snug ${primary ? "text-white/90" : "text-muted"}`}>{l.desc[lang]}</span>}
          {l.hours && <span className={`mt-1 inline-block rounded-full px-2 py-0.5 text-[11.5px] font-semibold ${primary ? "bg-white/15" : "bg-sage text-teal-dark"}`}>{l.hours[lang]}</span>}
        </span>
        <span className={`hidden shrink-0 rounded-full px-2.5 py-1 text-[12.5px] font-bold ${primary ? "sm:inline" : ""} ${primary ? "bg-white text-danger" : "bg-teal text-white"}`}>{copy.call[lang]}</span>
      </a>
      <CopyNumber value={l.display} lang={lang} dark={primary} />
    </li>
  );
}

export function EmergencyView({ data }: { data: EmergencyData }) {
  const lang = useLang();
  const t = useTranslations("emergency");
  const linkCls = "inline-flex min-h-12 items-center gap-2 rounded-lg px-1 text-[15px] font-semibold text-teal underline decoration-teal/40 underline-offset-4 hover:decoration-teal focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-heading";

  return (
    <div className="mx-auto grid w-full max-w-[1600px] xl:grid-cols-[minmax(0,1fr)_minmax(0,56rem)_minmax(0,1fr)] xl:gap-6 xl:px-4">
      {/* wide screens: the visitor's polaroids fill the side margins (decorative only) */}
      <SidePhotos side="left" lang={lang} />
    <div className="w-full min-w-0 px-4 pb-12 pt-4 xl:px-0" style={{ paddingBottom: "max(3rem, env(safe-area-inset-bottom))" }}>
      {/* the call area is completely still — nothing moves between the visitor and the numbers */}
      <div data-still="true">

      <h1 className="text-[clamp(1.25rem,4.6vw,1.5rem)] font-bold leading-snug text-heading">{copy.lead[lang]}</h1>
      <p className="mt-0.5 text-[14px] leading-snug text-ink/85">{copy.sub[lang]}</p>

      {/* call buttons — 999 first and most prominent */}
      <ul className="mt-3 grid gap-2 sm:grid-cols-2" aria-label={lang === "bn" ? "জরুরি নম্বর" : "Emergency numbers"}>
        <Line l={data.primary} lang={lang} primary />
        {data.others.map((l) => (
          <Line key={l.id} l={l} lang={lang} />
        ))}
      </ul>
      </div>

      {/* below the numbers: a gentle illustration and soft entrances (reduced-motion users get none) */}
      <div className="mt-4 grid gap-3 md:grid-cols-2">
      <div className="em-rise" style={{ animationDelay: "0.15s" }}>
        <HelpArtCard lang={lang} />
      </div>

      {/* right now */}
      {data.steps.length > 0 && (
        <section aria-labelledby="now-title" style={{ animationDelay: "0.25s" }} className="em-rise rounded-2xl border border-line bg-cream-2 p-3.5">
          <h2 id="now-title" className="text-[15.5px] font-bold text-heading">{copy.now[lang]}</h2>
          <ul className="mt-2 space-y-1.5">
            {data.steps.map((s) => (
              <li key={s.en} className="flex gap-2.5 text-[14px] leading-snug text-ink">
                <span className="mt-2 size-2 shrink-0 rounded-full bg-teal" aria-hidden="true" />
                {s[lang]}
              </li>
            ))}
          </ul>
        </section>
      )}

      </div>

      <div className="mt-3 grid gap-3 md:grid-cols-2">
      {/* if you can't talk — verified written channels only */}
      {data.noTalk && (data.noTalk.email || data.noTalk.page) && (
        <section aria-labelledby="notalk-title" style={{ animationDelay: "0.35s" }} className="em-rise rounded-2xl border border-line bg-white p-3.5">
          <h2 id="notalk-title" className="text-[15.5px] font-bold text-heading">{copy.noTalkTitle[lang]}</h2>
          <p className="mt-1 text-[13.5px] leading-snug text-ink/85">
            {copy.noTalkBody[lang]} <span className="font-semibold">{data.noTalk.name[lang]}</span>
          </p>
          <ul className="mt-2 space-y-1">
            {data.noTalk.email && (
              <li>
                <a href={`mailto:${data.noTalk.email}`} className={linkCls}>
                  <Mail className="size-4.5 shrink-0" aria-hidden="true" />
                  <span className="break-all">{data.noTalk.email}</span>
                </a>
              </li>
            )}
            {data.noTalk.page && (
              <li>
                <a href={data.noTalk.page} target="_blank" rel="noopener noreferrer" className={linkCls}>
                  <SquareArrowOutUpRight className="size-4.5 shrink-0" aria-hidden="true" />
                  {copy.page[lang]}
                </a>
              </li>
            )}
          </ul>
        </section>
      )}

      {/* quick exit note */}
      <section aria-labelledby="exit-title" style={{ animationDelay: "0.45s" }} className="em-rise rounded-2xl border border-line bg-white p-3.5">
        <h2 id="exit-title" className="text-[15px] font-bold text-heading">{t("exitTitle")}</h2>
        <p className="mt-1 text-[13px] leading-snug text-ink/80">{t("exitBody")}</p>
      </section>

      </div>

      <PolaroidStrip lang={lang} />

      {/* quiet navigation */}
      <nav aria-label={copy.more[lang]} className="mt-4 border-t border-line pt-3">
        <ul className="flex flex-wrap gap-x-5 gap-y-1">
          <li>
            <Link href={routes.assistant} className={linkCls}>
              <MessageCircleHeart className="size-4.5" aria-hidden="true" />
              {t("talk")}
            </Link>
          </li>
          <li>
            <Link href={routes.evidence} className={linkCls}>
              <FileText className="size-4.5" aria-hidden="true" />
              {copy.evidence[lang]}
            </Link>
          </li>
          <li>
            <Link href={routes.home} className={linkCls}>
              <ArrowLeft className="size-4.5" aria-hidden="true" />
              {t("back")}
            </Link>
          </li>
        </ul>
        <p className="mt-3 text-[13px] text-muted">{t("notService")}</p>
      </nav>
    </div>
      <SidePhotos side="right" lang={lang} />
    </div>
  );
}

/**
 * "You're not alone" illustration: a phone with a heart, held by two supporting hands.
 * Decorative only (aria-hidden). The heart beats gently and signal waves pulse; both stop for
 * reduced motion. It sits below the call buttons so it never delays reaching a number.
 */
function HelpArtCard({ lang }: { lang: "bn" | "en" }) {
  return (
    <div className="flex h-full items-center gap-3 overflow-hidden rounded-2xl border border-line bg-mint/60 p-3">
      <svg viewBox="0 0 120 110" className="h-24 w-26 shrink-0" aria-hidden="true">
        <circle cx="60" cy="56" r="46" fill="#fff" opacity="0.7" />
        <g fill="none" stroke="#176F65" strokeWidth="3" strokeLinecap="round">
          <path className="em-wave" d="M86 28 Q94 36 86 44" />
          <path className="em-wave" style={{ animationDelay: "0.4s" }} d="M93 22 Q106 36 93 50" />
          <path className="em-wave" d="M34 28 Q26 36 34 44" />
          <path className="em-wave" style={{ animationDelay: "0.4s" }} d="M27 22 Q14 36 27 50" />
        </g>
        <rect x="44" y="16" width="32" height="56" rx="7" fill="#164B49" />
        <rect x="48" y="22" width="24" height="40" rx="3" fill="#F8F7EF" />
        <circle cx="60" cy="67" r="2" fill="#DCECE5" />
        <path className="em-heart" d="M60 51 C53 45 51 41 54 38 C56.5 35.5 59 36.5 60 38.5 C61 36.5 63.5 35.5 66 38 C69 41 67 45 60 51Z" fill="#F28E76" />
        <path d="M22 96 C30 80 40 74 50 74 L58 74 C61 74 62 78 59 79 L50 81" fill="#FCEDE5" stroke="#164B49" strokeWidth="2" strokeLinejoin="round" />
        <path d="M98 96 C90 80 80 74 70 74 L62 74 C59 74 58 78 61 79 L70 81" fill="#F7E5AE" stroke="#164B49" strokeWidth="2" strokeLinejoin="round" />
        <path d="M14 104 L22 96 L36 104Z" fill="#176F65" />
        <path d="M106 104 L98 96 L84 104Z" fill="#F28E76" />
      </svg>
      <div className="min-w-0">
        <p className="text-[15px] font-bold leading-snug text-heading">{lang === "bn" ? "আপনি একা নন" : "You are not alone"}</p>
        <p className="mt-0.5 text-[13px] leading-snug text-ink/80">
          {lang === "bn" ? "সাহায্য একটি কলের দূরত্বে। ফোন করবেন কি না, কখন করবেন — সিদ্ধান্ত আপনার।" : "Help is one call away. Whether and when to call — it's your decision."}
        </p>
      </div>
    </div>
  );
}

const photos: { src: string; w: number; h: number; cap: Bi; tilt: number; tape: string }[] = [
  { src: "/illustrations/polaroids/bench-call.webp", w: 452, h: 490, cap: b("পাশে আছি", "Right beside you"), tilt: -3, tape: "bg-sun/80" },
  { src: "/illustrations/polaroids/window-support.webp", w: 436, h: 472, cap: b("একসাথে পথ খুঁজি", "Finding the way together"), tilt: 2.5, tape: "bg-peach" },
  { src: "/illustrations/polaroids/rooftop-talk.webp", w: 452, h: 472, cap: b("মন খুলে কথা", "Talking openly"), tilt: -2, tape: "bg-mint" },
  { src: "/illustrations/polaroids/friends-walk.webp", w: 454, h: 486, cap: b("আমরা একসাথে", "We are together"), tilt: 3, tape: "bg-sun/80" },
  { src: "/illustrations/family.webp", w: 590, h: 434, cap: b("পরিবার পাশে", "Family beside you"), tilt: -2.5, tape: "bg-mint" },
  { src: "/illustrations/scenes/campus-steps.webp", w: 1010, h: 526, cap: b("বন্ধুরা আছে", "Friends are here"), tilt: 2, tape: "bg-peach" },
];

/**
 * "We're with you" polaroids — the visitor's illustrations of friends supporting each other.
 * Below every number and section, so they never delay reaching help. Gentle fade-up and a
 * lift-and-straighten on hover; both are off for reduced motion.
 */
function PolaroidStrip({ lang }: { lang: "bn" | "en" }) {
  return (
    <section aria-labelledby="together-title" className="em-rise mt-6 xl:hidden" style={{ animationDelay: "0.5s" }}>
      <h2 id="together-title" className="text-center text-[16px] font-bold text-heading">{lang === "bn" ? "আমরা আছি পাশে" : "We are with you"}</h2>
      <ul className="mt-4 grid grid-cols-2 gap-x-4 gap-y-6 px-1 sm:grid-cols-3">
        {photos.map((p, i) => (
          <li key={p.src} className="em-rise" style={{ animationDelay: `${0.55 + i * 0.1}s` }}>
            <figure className="em-polaroid relative rounded-md bg-white p-2 pb-2.5 shadow-[0_18px_36px_-18px_rgb(23_63_60/0.55),0_3px_8px_-4px_rgb(23_63_60/0.2)]" style={{ ["--tilt" as string]: `${p.tilt}deg` }}>
              <span aria-hidden="true" className={`absolute -top-2.5 left-1/2 h-5 w-16 -translate-x-1/2 -rotate-3 rounded-[3px] shadow-[0_1px_2px_rgb(0_0_0/0.08)] ${p.tape}`} />
              <div className="overflow-hidden rounded-sm">
                <Image src={p.src} alt="" width={p.w} height={p.h} sizes="(min-width:640px) 200px, 45vw" className="aspect-12/13 h-auto w-full object-cover" />
              </div>
              <figcaption className="pt-2 text-center font-hand text-[1.05rem] leading-tight text-teal-dark">{p.cap[lang]}</figcaption>
            </figure>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Two polaroids per side margin on wide screens; they float gently (off for reduced motion). */
function SidePhotos({ side, lang }: { side: "left" | "right"; lang: "bn" | "en" }) {
  const pair = side === "left" ? [photos[0], photos[4], photos[1]] : [photos[2], photos[5], photos[3]];
  return (
    <aside aria-hidden="true" className="hidden xl:block">
      <div className="flex h-full flex-col items-center justify-around gap-8 py-8">
        {pair.map((p, i) => (
          <div
            key={p.src}
            className={`em-rise w-full max-w-52 ${i % 2 ? (side === "left" ? "translate-x-6" : "-translate-x-6") : ""}`}
            style={{ animationDelay: `${0.4 + i * 0.15 + (side === "right" ? 0.1 : 0)}s` }}
          >
            <div className={side === "left" ? "em-float" : "em-float-r"}>
              <figure className="em-polaroid relative rounded-md bg-white p-2 pb-2.5 shadow-[0_18px_36px_-18px_rgb(23_63_60/0.55),0_3px_8px_-4px_rgb(23_63_60/0.2)]" style={{ ["--tilt" as string]: `${p.tilt}deg` }}>
                <span className={`absolute -top-2.5 left-1/2 h-5 w-16 -translate-x-1/2 -rotate-3 rounded-[3px] shadow-[0_1px_2px_rgb(0_0_0/0.08)] ${p.tape}`} />
                <div className="overflow-hidden rounded-sm">
                  <Image src={p.src} alt="" width={p.w} height={p.h} sizes="216px" className="aspect-12/13 h-auto w-full object-cover" />
                </div>
                <figcaption className="pt-2 text-center font-hand text-[1.05rem] leading-tight text-teal-dark">{p.cap[lang]}</figcaption>
              </figure>
            </div>
          </div>
        ))}
      </div>
    </aside>
  );
}
