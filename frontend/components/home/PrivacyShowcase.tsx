"use client";

import { ArrowRight, Cpu, Fingerprint, ImageOff, Info, LockKeyhole, LogOut, MessageSquareOff, UserX, type LucideIcon } from "lucide-react";
import { motion } from "@/lib/reveal";
import Image from "next/image";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useEffect, useId, useState } from "react";
import { Leaf, Sparkle } from "@/components/animations/Decor";
import { routes } from "@/lib/routes";
import { scenes } from "@/lib/scenes";

const ease = [0.22, 1, 0.36, 1] as const;
const view = { once: true, margin: "0px 0px -60px 0px" } as const;

/** Each privacy "setting": icon and whether Pashe Thakbo has it switched on. */
const settings: { Icon: LucideIcon; on: boolean }[] = [
  { Icon: UserX, on: false },
  { Icon: MessageSquareOff, on: false },
  { Icon: ImageOff, on: false },
  { Icon: LogOut, on: true },
];

async function sha256Hex(text: string) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, "0")).join("");
}

/** A switch that slides into its state when scrolled into view (display only). */
function Toggle({ on, delay, label }: { on: boolean; delay: number; label: string }) {
  return (
    <span
      role="img"
      aria-label={label}
      className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full p-0.5 transition-colors duration-500 ${on ? "bg-teal" : "bg-[#dce6df]"}`}
    >
      <motion.span
        className="size-6 rounded-full bg-white shadow-[0_2px_4px_rgb(0_0_0/0.2)]"
        initial={{ x: on ? 0 : 20 }}
        whileInView={{ x: on ? 20 : 0 }}
        viewport={view}
        transition={{ type: "spring", stiffness: 420, damping: 26, delay }}
      />
    </span>
  );
}

/** Live SHA-256 demo. Runs only in the browser (Web Crypto); the text is never stored or sent. */
function FingerprintLab() {
  const t = useTranslations("privacy");
  const inputId = useId();
  const [text, setText] = useState(() => t("labDefault"));
  // [current, previous] so changed characters can flash
  const [[hash, prevHash], setHashes] = useState<[string, string]>(["", ""]);

  useEffect(() => {
    let alive = true;
    sha256Hex(text).then((h) => {
      if (alive) setHashes(([cur]) => [h, cur]);
    });
    return () => {
      alive = false;
    };
  }, [text]);

  const chars = (hash || "·".repeat(64)).split("");

  return (
    <div className="relative rounded-3xl border border-line bg-white/95 p-5 shadow-lift backdrop-blur sm:p-6">
      <div className="flex items-center gap-3">
        <span className="grid size-10 place-items-center rounded-2xl bg-teal text-white shadow-[0_8px_16px_-8px_rgb(23_111_101/0.8)]">
          <Fingerprint className="size-5" aria-hidden="true" />
        </span>
        <div>
          <p className="text-[16px] font-bold text-heading">{t("labTitle")}</p>
          <p className="text-[13px] leading-snug text-muted">{t("labHint")}</p>
        </div>
      </div>

      <label htmlFor={inputId} className="mt-4 block text-[12.5px] font-semibold text-muted">
        {t("labInputLabel")}
      </label>
      <input
        id={inputId}
        value={text}
        onChange={(e) => setText(e.target.value)}
        maxLength={120}
        autoComplete="off"
        spellCheck={false}
        className="mt-1 w-full rounded-xl border border-line bg-cream px-3.5 py-2.5 text-[15px] text-ink outline-none transition focus:border-teal focus:bg-white focus:ring-4 focus:ring-teal/10"
      />

      <p className="mt-4 text-[12.5px] font-semibold text-muted">{t("hashLabel")}</p>
      <p
        className="mt-1.5 grid grid-cols-16 gap-y-0.5 rounded-xl bg-teal-dark px-3 py-3 font-mono text-[12px] leading-5 text-[#dce6df] sm:text-[12.5px]"
        role="group"
        aria-label="SHA-256"
      >
        {/* read once as a value, not as 64 letters; no live region (it would re-read on every keystroke) */}
        <span className="sr-only">{hash}</span>
        {chars.map((c, i) => {
          const changed = prevHash !== "" && prevHash[i] !== c;
          return (
            <motion.span
              key={`${i}-${c}`}
              aria-hidden="true"
              className="text-center"
              initial={changed ? { color: "#f28e76", y: -4, opacity: 0.4 } : false}
              animate={{ color: "#dce6df", y: 0, opacity: 1 }}
              transition={{ duration: 0.6, ease }}
            >
              {c}
            </motion.span>
          );
        })}
      </p>
      <p className="mt-3 flex items-center gap-2 text-[12.5px] font-medium text-teal">
        <Cpu className="size-3.5 shrink-0" aria-hidden="true" />
        {t("labLocal")}
      </p>
    </div>
  );
}

export function PrivacyShowcase() {
  const t = useTranslations("privacy");
  const ts = useTranslations("scenes");
  const labels = t.raw("settings") as string[];

  return (
    <section aria-labelledby="privacy-title" className="relative mx-auto max-w-384 px-4 pt-12 sm:px-6 lg:px-10 lg:pt-16 xl:px-18">
      <div className="relative overflow-hidden rounded-4xl border border-[#dce6df] bg-[linear-gradient(160deg,#f8f7ef_0%,#f8f7ef_50%,#f2f5ef_100%)] px-5 py-10 shadow-soft sm:px-10 lg:px-14 lg:py-14">
        {/* faint shield watermark + glows */}
        <LockKeyhole aria-hidden="true" className="absolute -right-10 -top-10 size-72 rotate-12 text-teal/4" strokeWidth={1} />
        <span aria-hidden="true" className="absolute -bottom-24 left-1/3 size-80 rounded-full bg-sun/35 blur-3xl" />
        <Leaf className="absolute left-[4%] top-8 w-6 text-teal/35 animate-sway" />

        <div className="relative grid items-center gap-12 lg:grid-cols-2 lg:gap-14">
          {/* ——— left: message + settings ——— */}
          <div>
            <motion.p
              className="inline-flex items-center gap-2 rounded-full border border-[#dce6df] bg-white/80 px-3 py-1 text-[13.5px] font-semibold text-teal"
              initial={{ opacity: 0, y: 10 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={view}
              transition={{ duration: 0.6, ease }}
            >
              <LockKeyhole className="size-3.5" aria-hidden="true" />
              {t("eyebrow")}
            </motion.p>
            <h2 id="privacy-title" className="mt-4 font-bangla font-bold leading-[1.2] text-heading">
              <motion.span
                className="block text-[clamp(1.9rem,3.6vw,2.7rem)]"
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={view}
                transition={{ duration: 0.7, ease }}
              >
                {t("titleA")}
              </motion.span>
              <motion.span
                className="relative mt-1 inline-block font-hand text-[clamp(2.1rem,4vw,3rem)] font-normal text-teal"
                initial={{ opacity: 0, x: -16 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={view}
                transition={{ duration: 0.7, delay: 0.25, ease }}
              >
                {t("titleB")}
                <Sparkle className="absolute -right-6 -top-1 w-4 text-coral" />
              </motion.span>
            </h2>
            <p className="mt-5 max-w-xl text-[16.5px] leading-[1.85] text-ink/85">{t("p1")}</p>

            {/* settings panel */}
            <motion.div
              className="mt-7 max-w-xl overflow-hidden rounded-3xl border border-line bg-white/90 shadow-soft"
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={view}
              transition={{ duration: 0.7, ease }}
            >
              <p className="flex items-center gap-2 border-b border-line bg-cream/70 px-5 py-3 text-[13.5px] font-semibold text-heading">
                <span className="flex gap-1" aria-hidden="true">
                  <span className="size-2.5 rounded-full bg-coral/70" />
                  <span className="size-2.5 rounded-full bg-sun" />
                  <span className="size-2.5 rounded-full bg-[#dce6df]" />
                </span>
                {t("settingsTitle")}
              </p>
              <ul className="divide-y divide-line">
                {settings.map(({ Icon, on }, i) => (
                  <li key={labels[i]} className="flex items-center gap-3.5 px-5 py-3.5">
                    <span className={`grid size-9 shrink-0 place-items-center rounded-xl ${on ? "bg-sage text-teal" : "bg-[#fcede5] text-teal"}`}>
                      <Icon className="size-4.5" aria-hidden="true" />
                    </span>
                    <span className="flex-1 text-[15px] font-medium text-ink">{labels[i]}</span>
                    <span className={`text-[12.5px] font-bold uppercase ${on ? "text-teal" : "text-teal"}`} aria-hidden="true">
                      {on ? t("on") : t("off")}
                    </span>
                    <Toggle on={on} delay={0.3 + i * 0.15} label={`${labels[i]}: ${on ? t("on") : t("off")}`} />
                  </li>
                ))}
              </ul>
            </motion.div>

            <Link
              href={routes.evidence}
              className="group mt-7 inline-flex min-h-12 items-center gap-2 rounded-full bg-teal px-6 text-[15.5px] font-semibold text-white shadow-[0_10px_24px_-12px_rgb(23_111_101/0.7)] transition-all duration-300 hover:-translate-y-0.5 hover:bg-teal-600"
            >
              <Fingerprint className="size-4.5" aria-hidden="true" />
              {t("cta")}
              <ArrowRight className="size-4.5 transition-transform group-hover:translate-x-1" aria-hidden="true" />
            </Link>
          </div>

          {/* ——— right: arched picture + fingerprint lab ——— */}
          <div className="relative mx-auto w-full max-w-[480px]">
            <motion.div
              className="relative mx-auto w-[82%]"
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={view}
              transition={{ duration: 0.8, ease }}
            >
              <div className="overflow-hidden rounded-t-[999px] rounded-b-3xl border-[6px] border-white bg-white shadow-lift">
                <Image
                  src={scenes.library}
                  alt={ts("library.alt")}
                  sizes="(min-width: 1024px) 400px, 80vw"
                  className="aspect-[4/3.4] h-auto w-full object-cover"
                />
              </div>
              <motion.span
                className="absolute -left-4 top-1/3 inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-3 py-1.5 text-[12.5px] font-semibold text-heading shadow-lift"
                initial={{ opacity: 0, x: -14 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={view}
                transition={{ duration: 0.6, delay: 0.5, ease }}
              >
                <LockKeyhole className="size-3.5 text-coral" aria-hidden="true" />
                {t("badge")}
              </motion.span>
            </motion.div>

            <motion.div
              className="relative -mt-14 sm:ml-8"
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={view}
              transition={{ duration: 0.8, delay: 0.2, ease }}
            >
              <FingerprintLab />
            </motion.div>

            <p className="mt-4 flex items-start gap-2 rounded-2xl border border-[#f7e5ae] bg-[#fcede5] px-4 py-3 text-[13.5px] leading-relaxed text-[#244b49] sm:ml-8">
              <Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              {t("p2")}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
