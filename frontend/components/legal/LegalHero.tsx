"use client";

import { BadgeCheck, CalendarCheck, Phone, Scale, UserX } from "lucide-react";
import { motion, useMotionValue, useSpring, useTransform } from "motion/react";
import { useTranslations } from "next-intl";
import { useEffect, type ReactNode } from "react";
import { Leaf } from "@/components/animations/Decor";
import { Scene3D } from "@/components/media/Scene3D";
import { useFinePointer } from "@/hooks/useFinePointer";
import { useReducedMotionSafe } from "@/hooks/useReducedMotionSafe";
import { emergencyContacts } from "@/lib/emergency";

const ease = [0.22, 1, 0.36, 1] as const;

/** Hero: plain-language intro + a 3D, pointer-parallax illustration (decorative only — no legal content in 3D). */
export function LegalHero() {
  const t = useTranslations("legalPage");
  const te = useTranslations("emergencyNumbers");
  const reduce = useReducedMotionSafe();
  const fine = useFinePointer();
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const sx = useSpring(mx, { stiffness: 60, damping: 16 });
  const sy = useSpring(my, { stiffness: 60, damping: 16 });
  const rotY = useTransform(sx, (v) => v * 10);
  const rotX = useTransform(sy, (v) => v * -8);
  const chipA = { x: useTransform(sx, (v) => v * 26), y: useTransform(sy, (v) => v * 26) };
  const chipB = { x: useTransform(sx, (v) => v * -20), y: useTransform(sy, (v) => v * -20) };
  const chipC = { x: useTransform(sx, (v) => v * 34), y: useTransform(sy, (v) => v * 34) };

  useEffect(() => {
    if (reduce || !fine) return;
    const onMove = (e: PointerEvent) => {
      mx.set(e.clientX / window.innerWidth - 0.5);
      my.set(e.clientY / window.innerHeight - 0.5);
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, [reduce, fine, mx, my]);

  const chip = (Icon: typeof Scale, text: string, cls: string): ReactNode => (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-line bg-white px-3 py-1.5 text-[13px] font-semibold text-heading shadow-lift ${cls}`}>
      <Icon className="size-4 text-teal" aria-hidden="true" />
      {text}
    </span>
  );
  const chips = t.raw("heroChips") as string[];

  return (
    <section aria-labelledby="legal-title" className="relative mx-auto max-w-384 overflow-hidden px-4 pt-10 sm:px-6 lg:px-10 lg:pt-14 xl:px-18">
      <Leaf className="absolute left-[3%] top-16 w-6 text-teal/35 animate-sway" />
      <div className="grid items-center gap-12 lg:grid-cols-[1.05fr_1fr]">
        <div>
          <motion.p initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease }} className="flex w-fit items-center gap-2 rounded-full bg-mint px-3 py-1 text-[13.5px] font-semibold text-teal">
            <Scale className="size-3.5" aria-hidden="true" />
            {t("eyebrow")}
          </motion.p>
          <motion.h1 id="legal-title" initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.08, ease }} className="mt-4 text-[clamp(2.1rem,4.6vw,3.4rem)] font-bold leading-[1.15] text-heading">
            {t("title")}
          </motion.h1>
          <motion.p initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.16, ease }} className="mt-4 max-w-xl text-[17px] leading-[1.8] text-ink/85">
            {t("intro")}
          </motion.p>
          {/* emergency numbers from the central constants — tap to call, never automatic */}
          <div className="mt-6">
            <p className="text-[13.5px] font-semibold text-muted">{t("emergencyTitle")}:</p>
            <ul className="mt-2 flex flex-wrap gap-2">
              {emergencyContacts.map((c) => (
                <li key={c.id}>
                  <a href={`tel:${c.tel}`} title={te(c.id)} className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-line bg-white px-3.5 text-[14px] font-bold text-heading hover:border-teal">
                    <Phone className="size-3.5 text-teal" aria-hidden="true" />
                    {c.display}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* 3D composition */}
        <div className="relative mx-auto w-full max-w-[460px] py-6" style={{ perspective: 1200 }}>
          <motion.div style={{ rotateY: rotY, rotateX: rotX, transformStyle: "preserve-3d" }} initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.9, ease }}>
            <Scene3D scene="noticeBoard" turn={-8} plates={["#F7E5AE", "#DCECE5"]} preload sizes="(min-width: 1024px) 440px, 90vw" />
          </motion.div>

          {/* spinning 3D scales coin */}
          <div className="absolute -right-2 -top-1 z-20 size-20 sm:-right-6" style={{ perspective: 600 }} aria-hidden="true">
            <div className="relative size-full animate-[coin_7s_ease-in-out_infinite] transform-3d">
              <span className="absolute inset-0 grid place-items-center rounded-full border-4 border-white bg-teal text-white shadow-lift backface-hidden">
                <Scale className="size-8" />
              </span>
              <span className="absolute inset-0 grid place-items-center rounded-full border-4 border-white bg-sun text-teal-dark shadow-lift backface-hidden rotate-y-180">
                <BadgeCheck className="size-8" />
              </span>
            </div>
          </div>

          {/* floating chips at different depths */}
          <motion.div style={chipA} className="absolute -left-3 top-[30%] z-20 animate-float sm:-left-8">
            {chip(BadgeCheck, chips[0], "")}
          </motion.div>
          <motion.div style={chipB} className="absolute -right-2 bottom-[22%] z-20 animate-float-slow sm:-right-8">
            {chip(CalendarCheck, chips[1], "")}
          </motion.div>
          <motion.div style={chipC} className="absolute -top-3 left-2 z-20 animate-float [animation-delay:-3s] sm:-bottom-3 sm:left-auto sm:right-[10%] sm:top-auto">
            {chip(UserX, chips[2], "")}
          </motion.div>
        </div>
      </div>
    </section>
  );
}
