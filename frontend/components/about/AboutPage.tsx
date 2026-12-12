"use client";

import { ArrowRight, Ear, Heart, HeartHandshake, Mail, RefreshCw, ShieldCheck, Sparkles } from "lucide-react";
import { motion } from "@/lib/reveal";
import Image from "next/image";
import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import { BondhuFace } from "@/components/chat/BondhuFace";
import { RevealWords } from "@/components/resources/Scenes";
import { SectionTitle, useLang } from "@/components/resources/shared";
import { useReducedMotionSafe } from "@/hooks/useReducedMotionSafe";
import { routes } from "@/lib/routes";
import { team, type Member } from "@/lib/team";

const ease = [0.22, 1, 0.36, 1] as const;

function Polaroid({ m, i, size = "card" }: { m: Member; i: number; size?: "card" | "mini" }) {
  const lang = useLang();
  const mini = size === "mini";
  return (
    <figure className={`em-polaroid relative bg-white shadow-lift ${mini ? "p-1.5 pb-1" : "p-2.5 pb-2"}`} style={{ ["--tilt" as string]: `${m.tilt}deg` }}>
      <span aria-hidden="true" className={`absolute -top-2.5 left-1/2 z-10 h-5 -translate-x-1/2 rounded-[2px] opacity-90 shadow-sm ${m.tape} ${mini ? "w-10 -rotate-3" : "w-16 rotate-2"}`} />
      <div className="relative overflow-hidden">
        <Image src={`/team/${m.id}.webp`} alt={mini ? "" : m.name[lang]} width={480} height={600} sizes={mini ? "120px" : "(min-width:1024px) 210px, 45vw"} priority={i < 2} className="aspect-4/5 h-auto w-full object-cover transition-transform duration-500 hover:scale-105" />
        <span aria-hidden="true" className="pointer-events-none absolute inset-0 bg-linear-to-t from-teal-dark/15 to-transparent" />
      </div>
      {!mini && (
        <figcaption className="pt-2 text-center">
          <span className="block font-hand text-[clamp(1rem,1.6vw,1.2rem)] leading-tight text-teal-dark">{m.name[lang]}</span>
          <span className={`mt-1.5 inline-block rounded-full px-2.5 py-0.5 text-[11.5px] font-bold leading-snug sm:text-[12px] ${m.tone}`}>{m.role[lang]}</span>
        </figcaption>
      )}
    </figure>
  );
}


const noop = () => () => {};

function FbIcon({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
      <path d="M13.5 21v-7.5h2.5l.4-3h-2.9V8.6c0-.9.3-1.5 1.5-1.5h1.6V4.4c-.3 0-1.2-.1-2.3-.1-2.3 0-3.8 1.4-3.8 3.9v2.3H8v3h2.5V21h3z" />
    </svg>
  );
}

/** Team card: tap / click / Enter flips it to show the member's contact details. */
function FlipCard({ m, i }: { m: Member; i: number }) {
  const lang = useLang();
  const [flipped, setFlipped] = useState(false);
  const c = m.contact;
  // The address is joined only in the browser after hydration, so it never appears as plain text in the server HTML.
  const hydrated = useSyncExternalStore(noop, () => true, () => false);
  const email = hydrated && c.email ? c.email.join("@") : "";
  const rows = [
    email && { key: "email", Icon: Mail, label: email, href: `mailto:${email}`, tone: "bg-mint text-teal" },
    c.facebook && { key: "fb", Icon: FbIcon, label: lang === "bn" ? "ফেসবুক প্রোফাইল" : "Facebook profile", href: c.facebook, tone: "bg-sun/60 text-teal-dark" },
  ].filter((r): r is { key: string; Icon: typeof Mail; label: string; href: string; tone: string } => !!r);

  return (
    <div
      className="min-w-0 [perspective:1200px]"
      onPointerEnter={(e) => e.pointerType === "mouse" && setFlipped(true)}
      onPointerLeave={(e) => e.pointerType === "mouse" && setFlipped(false)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setFlipped(false);
      }}
    >
      <div className={`relative grid min-w-0 transition-transform duration-700 [transform-style:preserve-3d] ${flipped ? "[transform:rotateY(180deg)]" : ""}`}>
        {/* front: photo */}
        <button
          type="button"
          onClick={() => setFlipped(true)}
          aria-hidden={flipped}
          tabIndex={flipped ? -1 : 0}
          aria-label={lang === "bn" ? `${m.name.bn} — যোগাযোগ দেখুন` : `${m.name.en} — see contact`}
          className="group col-start-1 row-start-1 block cursor-pointer text-left [backface-visibility:hidden]"
        >
          <Polaroid m={m} i={i} />
          <span className="pointer-events-none absolute right-3 top-3 z-10 grid size-8 place-items-center rounded-full bg-white/90 text-teal shadow-soft transition group-hover:rotate-180">
            <RefreshCw className="size-4" aria-hidden="true" />
          </span>
        </button>

        {/* back: contact */}
        <div
          aria-hidden={!flipped}
          onClick={(e) => {
            if (!(e.target as HTMLElement).closest("a")) setFlipped(false);
          }}
          className="col-start-1 row-start-1 flex min-w-0 cursor-pointer flex-col overflow-hidden bg-white p-2 shadow-lift [backface-visibility:hidden] [transform:rotateY(180deg)] sm:p-2.5"
        >
          <span aria-hidden="true" className={`absolute -top-2.5 left-1/2 z-10 h-5 w-16 -translate-x-1/2 -rotate-2 rounded-[2px] opacity-90 shadow-sm ${m.tape}`} />
          <div className="flex min-w-0 flex-1 flex-col items-center justify-center rounded-sm bg-linear-to-b from-cream-2 to-white px-1.5 pb-2 pt-4 text-center">
            <span className="block size-16 overflow-hidden rounded-full border-4 border-white shadow-soft"><Image src={`/team/${m.id}.webp`} alt="" width={480} height={600} sizes="128px" className="size-full scale-[1.55] object-cover" style={{ objectPosition: m.face, transformOrigin: m.face }} /></span>
            <p className="mt-2 font-hand text-[clamp(1rem,1.6vw,1.15rem)] leading-tight text-teal-dark">{m.name[lang]}</p>
            <span className={`mt-1 inline-block rounded-full px-2.5 py-0.5 text-[11px] font-bold leading-snug ${m.tone}`}>{m.role[lang]}</span>
            <ul className="mt-3 w-full min-w-0 space-y-1.5">
              {rows.length ? (
                rows.map((r) => (
                  <li key={r.key}>
                    <a
                      href={r.href}
                      tabIndex={flipped ? 0 : -1}
                      {...(r.key === "fb" ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                      className="flex min-h-10 min-w-0 items-center gap-1.5 rounded-xl border border-line bg-white px-1.5 py-1 text-left text-[11px] font-semibold leading-tight text-teal-dark sm:text-[11.5px] transition hover:border-teal/40 hover:bg-mint"
                    >
                      <span className={`grid size-6 shrink-0 place-items-center rounded-lg ${r.tone}`}>
                        <r.Icon className="size-3.5" />
                      </span>
                      <span className="min-w-0 break-all">{r.label}</span>
                    </a>
                  </li>
                ))
              ) : (
                <li className="rounded-xl border border-dashed border-line bg-white px-2 py-3 text-[12px] text-muted">
                  {lang === "bn" ? "যোগাযোগের তথ্য শিগগিরই যোগ হবে।" : "Contact details coming soon."}
                </li>
              )}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}

export function AboutPage() {
  const lang = useLang();
  const reduce = useReducedMotionSafe();
  const rise = (d: number) => ({ initial: reduce ? false : { opacity: 0, y: 16 }, animate: { opacity: 1, y: 0 }, transition: { duration: reduce ? 0 : 0.5, delay: reduce ? 0 : d, ease } });

  return (
    <div className="pb-10">
      {/* hero */}
      <section aria-labelledby="about-title" className="relative isolate overflow-hidden">
        <div aria-hidden="true" className="absolute inset-0 -z-10 bg-linear-to-b from-cream-2 via-cream to-cream" />
        <div aria-hidden="true" className="absolute -right-32 -top-32 -z-10 size-104 rounded-full bg-mint/60 blur-3xl" />
        <div aria-hidden="true" className="absolute -bottom-32 -left-24 -z-10 size-88 rounded-full bg-peach/70 blur-3xl" />
        <div className="mx-auto grid max-w-6xl items-center gap-6 px-4 pb-6 pt-5 sm:px-6 sm:pt-8 lg:grid-cols-[1fr_1.1fr]">
          <div className="min-w-0">
            <motion.p {...rise(0)} className="flex w-fit items-center gap-2 rounded-full bg-mint px-3 py-1 text-[13px] font-semibold text-teal">
              <HeartHandshake className="size-4" aria-hidden="true" />
              {lang === "bn" ? "আমাদের সম্পর্কে" : "About us"}
            </motion.p>
            <h1 id="about-title" className="mt-3 text-[clamp(1.6rem,4vw,2.7rem)] font-bold leading-[1.15] text-heading">
              <RevealWords text={lang === "bn" ? "আমরা পাশে থাকতে চাই — প্রথম বার্তা থেকে বাস্তব সাহায্য পর্যন্ত" : "We want to stand by you — from the first message to real help"} delay={0.08} />
            </h1>
            <motion.p {...rise(0.3)} className="mt-3 max-w-xl text-[14.5px] leading-relaxed text-muted sm:text-[16px]">
              {lang === "bn"
                ? "পাশে থাকবো একটি বাংলা-প্রথম সহচর — প্রযুক্তি-সহায়ক লিঙ্গভিত্তিক সহিংসতার শিকার মানুষ ও তাদের পরিবারের জন্য। পাঁচজন শিক্ষার্থী মিলে আমরা এটি তৈরি করছি।"
                : "Pashe Thakbo is a Bangla-first companion for people facing technology-facilitated gender-based violence, and their families. Five students are building it together."}
            </motion.p>
            <motion.div {...rise(0.4)} className="mt-4 flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-teal px-3.5 py-1.5 text-[13px] font-bold text-white shadow-soft">
                <Sparkles className="size-4 text-sun" aria-hidden="true" />
                Team Last_Call
              </span>
              <span className="rounded-full border border-teal/20 bg-white px-3 py-1.5 text-[13px] font-semibold text-teal-dark">AUST · AIUB</span>
            </motion.div>
          </div>

          {/* illustration + Bondhu bubble + sticky note (decorative) */}
          <div aria-hidden="true" className="relative mx-auto h-[17rem] w-full max-w-[19rem] sm:h-[25rem] sm:max-w-md">
            <motion.div
              className="absolute left-[14%] top-[4%] w-[58%]"
              initial={reduce ? false : { opacity: 0, y: -40, rotate: -10 }}
              animate={{ opacity: 1, y: 0, rotate: 0 }}
              transition={reduce ? { duration: 0 } : { delay: 0.15, type: "spring", stiffness: 150, damping: 14 }}
            >
              <div className={reduce ? "" : "em-float"}>
                <figure className="em-polaroid relative drop-shadow-[0_18px_22px_rgb(23_63_60/0.22)]" style={{ ["--tilt" as string]: "-4deg" }}>
                  <Image src="/illustrations/takedown/laptop-help.webp" alt="" width={640} height={808} priority sizes="(min-width:640px) 260px, 180px" className="h-auto w-full" />
                </figure>
              </div>
            </motion.div>

            {/* Bondhu speech bubble */}
            <motion.div
              className="absolute right-0 top-[10%] w-[46%] sm:w-[44%]"
              initial={reduce ? false : { opacity: 0, x: 30, scale: 0.9 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              transition={reduce ? { duration: 0 } : { delay: 0.55, type: "spring", stiffness: 180, damping: 16 }}
            >
              <div className="flex items-start gap-1.5 rounded-2xl rounded-tr-md border border-line bg-white p-2 shadow-lift sm:gap-2 sm:p-2.5">
                <BondhuFace size={30} warm className="shrink-0" />
                <p className="text-[11.5px] font-semibold leading-snug text-teal-dark sm:text-[13px]">{lang === "bn" ? "আমি আছি। নিজের গতিতে বলুন।" : "I'm here. Take your time."}</p>
              </div>
            </motion.div>

            {/* sticky note */}
            <motion.div
              className="absolute bottom-[4%] left-0 w-[44%] sm:w-[40%]"
              initial={reduce ? false : { opacity: 0, y: 30, rotate: 0 }}
              animate={{ opacity: 1, y: 0, rotate: -6 }}
              transition={reduce ? { duration: 0 } : { delay: 0.75, type: "spring", stiffness: 160, damping: 14 }}
            >
              <div className="relative rounded-md bg-sun px-3 pb-2.5 pt-4 shadow-lift">
                <span className="absolute -top-2 left-1/2 h-4 w-10 -translate-x-1/2 rotate-3 rounded-[2px] bg-peach/90" />
                <p className="font-hand text-[clamp(0.9rem,1.7vw,1.15rem)] leading-tight text-teal-dark">{lang === "bn" ? "৫ জন · ৫টি দক্ষতা · ১টি লক্ষ্য" : "5 people · 5 skills · 1 goal"}</p>
              </div>
            </motion.div>

            {/* soft hearts */}
            {[
              { c: "right-[16%] bottom-[22%] size-5 text-coral", d: 0.9 },
              { c: "left-[4%] top-[8%] size-4 text-teal", d: 1 },
              { c: "right-[4%] bottom-[6%] size-4 text-sun", d: 1.1 },
            ].map((h, k) => (
              <motion.span key={k} className={`absolute ${h.c}`} initial={reduce ? false : { opacity: 0, scale: 0 }} animate={{ opacity: 1, scale: 1 }} transition={reduce ? { duration: 0 } : { delay: h.d, type: "spring", stiffness: 260, damping: 14 }}>
                <span className={`block ${reduce ? "" : k % 2 ? "em-float-r" : "em-float"}`}>
                  <Heart className="size-full" fill="currentColor" />
                </span>
              </motion.span>
            ))}
          </div>
        </div>
      </section>

      {/* team */}
      <section aria-labelledby="team-title" className="relative isolate overflow-hidden bg-cream-2 py-8 sm:py-10">
        <div aria-hidden="true" className="absolute -left-20 top-10 -z-10 size-64 rounded-full bg-sun/30 blur-3xl" />
        <div aria-hidden="true" className="absolute -right-20 bottom-0 -z-10 size-72 rounded-full bg-mint/70 blur-3xl" />
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <SectionTitle id="team-title" eyebrow="Team Last_Call · AUST & AIUB" title={lang === "bn" ? "যারা এটি তৈরি করছে" : "The people building it"} sub={lang === "bn" ? "প্রযুক্তি, নকশা, ভাষা, জেন্ডার ও আইন — পাঁচটি দিক, একটি লক্ষ্য।" : "Technology, design, language, gender and law — five angles, one goal."} />
          <ul className="mt-8 grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-5 lg:gap-x-5 [&>li]:min-w-0">
            {team.map((m, i) => (
              <motion.li
                key={m.id}
                initial={reduce ? false : { opacity: 0, y: 30, rotate: m.tilt * 2 }}
                whileInView={{ opacity: 1, y: 0, rotate: 0 }}
                viewport={{ once: true, margin: "0px 0px -40px 0px" }}
                transition={{ type: "spring", stiffness: 140, damping: 16, delay: i * 0.08 }}
                className={i === team.length - 1 ? "col-span-2 mx-auto w-1/2 sm:col-span-1 sm:w-auto" : ""}
              >
                <FlipCard m={m} i={i} />
              </motion.li>
            ))}
          </ul>
        </div>
      </section>

      {/* promise */}
      <section aria-labelledby="promise-title" className="mx-auto max-w-6xl px-4 pt-8 sm:px-6">
        <div className="relative isolate overflow-hidden rounded-3xl bg-linear-to-br from-teal-dark via-teal to-teal-600 p-5 text-white shadow-lift sm:p-7">
          <div aria-hidden="true" className="absolute -right-10 -top-10 -z-10 size-48 rounded-full bg-white/10" />
          <div aria-hidden="true" className="absolute -bottom-16 left-1/3 -z-10 size-56 rounded-full bg-mint/10" />
          <div className="grid items-center gap-5 md:grid-cols-[1fr_auto]">
            <div>
              <ul className="flex flex-wrap gap-2">
                {[
                  { Icon: Ear, t: lang === "bn" ? "মন দিয়ে শুনব" : "We'll listen", c: "bg-white text-teal" },
                  { Icon: ShieldCheck, t: lang === "bn" ? "বিশ্বাস করব" : "We'll believe you", c: "bg-sun text-teal-dark" },
                  { Icon: HeartHandshake, t: lang === "bn" ? "পাশে থাকব" : "We'll stand by you", c: "bg-peach text-teal-dark" },
                ].map(({ Icon, t, c }) => (
                  <li key={t} className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[13px] font-bold shadow-soft transition hover:-translate-y-0.5 ${c}`}>
                    <Icon className="size-4" aria-hidden="true" />
                    {t}
                  </li>
                ))}
              </ul>
              <h2 id="promise-title" className="mt-3 font-hand text-[clamp(1.6rem,3.4vw,2.3rem)] leading-tight text-sun">
                {lang === "bn" ? "পাশে থাকবো — এটাই আমাদের কথা।" : "“Pashe Thakbo” — we’ll stand by you."}
              </h2>
              <p className="mt-1.5 max-w-2xl text-[14.5px] leading-relaxed text-white/85">
                {lang === "bn"
                  ? "আমরা জরুরি সেবা বা আইনি প্রতিষ্ঠান নই, আইনি পরামর্শও দিই না। আমরা সঠিক, যাচাই করা সাহায্যের পথ দেখাই। বিপদে থাকলে ৯৯৯-এ কল করুন।"
                  : "We are not an emergency service or a legal body, and we don't give legal advice. We point to the right, checked help. If you are in danger, call 999."}
              </p>
            </div>
            <div className="flex flex-wrap gap-2.5 md:flex-col">
              <Link href={routes.help} className="inline-flex min-h-11 items-center gap-2 rounded-full bg-white px-5 text-[14px] font-bold text-teal transition hover:-translate-y-0.5">
                {lang === "bn" ? "সাহায্যের পথ দেখুন" : "Find help"}
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
              <Link href={routes.assistant} className="inline-flex min-h-11 items-center gap-2 rounded-full border-2 border-white/60 px-5 text-[14px] font-bold text-white transition hover:-translate-y-0.5 hover:bg-white/10">
                {lang === "bn" ? "বন্ধুর সাথে কথা বলুন" : "Talk to Bondhu"}
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
