"use client";

import { motion, useMotionValue, useScroll, useSpring, useTransform } from "motion/react";
import Image from "next/image";
import { useEffect, useRef } from "react";
import { HeartOutline, Leaf, Sparkle, Swash } from "@/components/animations/Decor";
import { useFinePointer } from "@/hooks/useFinePointer";
import heroImg from "@/public/illustrations/hero-woman.webp";
import { useReducedMotionSafe } from "@/hooks/useReducedMotionSafe";

type HeroArtProps = { alt: string; notes: [string, string, string]; lang: string };

const particles = [
  { left: "12%", top: "62%", size: 7, color: "#F7E5AE", delay: 0 },
  { left: "30%", top: "78%", size: 5, color: "#DCECE5", delay: 2.4 },
  { left: "54%", top: "70%", size: 6, color: "#F7E5AE", delay: 4.1 },
  { left: "78%", top: "64%", size: 5, color: "#F7E5AE", delay: 1.2 },
  { left: "88%", top: "40%", size: 4, color: "#DCECE5", delay: 6 },
  { left: "44%", top: "30%", size: 4, color: "#F7E5AE", delay: 3.3 },
];

/**
 * Layered hero illustration: the scene, an affirmation note in real (translatable) text,
 * and floating shapes at different depths. Pointer parallax on fine pointers, a little
 * scroll parallax everywhere, and nothing moves with reduced motion.
 */
export function HeroArt({ alt, notes, lang }: HeroArtProps) {
  const reduce = useReducedMotionSafe() ?? false;
  const fine = useFinePointer();
  const ref = useRef<HTMLDivElement>(null);

  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const sx = useSpring(mx, { stiffness: 60, damping: 18 });
  const sy = useSpring(my, { stiffness: 60, damping: 18 });

  useEffect(() => {
    if (reduce || !fine) return;
    const onMove = (e: PointerEvent) => {
      mx.set(e.clientX / window.innerWidth - 0.5);
      my.set(e.clientY / window.innerHeight - 0.5);
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, [reduce, fine, mx, my]);

  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const sceneScroll = useTransform(scrollYProgress, [0, 1], [0, reduce ? 0 : 50]);
  const noteScroll = useTransform(scrollYProgress, [0, 1], [0, reduce ? 0 : -40]);

  // depth layers: scene moves least, foreground decor most
  const sceneX = useTransform(sx, (v) => v * -12);
  const sceneY = useTransform([sy, sceneScroll], ([p, s]: number[]) => p * -8 + s);
  const midX = useTransform(sx, (v) => v * 22);
  const midY = useTransform(sy, (v) => v * 16);
  const nearX = useTransform(sx, (v) => v * 40);
  const nearY = useTransform(sy, (v) => v * 28);
  const tiltY = useTransform(sx, (v) => v * 4);
  const tiltX = useTransform(sy, (v) => v * -3);

  const ease = [0.22, 1, 0.36, 1] as const;

  return (
    <div ref={ref} className="relative w-full @container" style={{ perspective: 1200 }}>
      {/* soft glow behind the scene */}
      <div
        aria-hidden="true"
        className="absolute inset-x-[-6%] top-[-10%] bottom-0 rounded-[50%] bg-[radial-gradient(closest-side,rgba(220,236,229,0.9),transparent)] blur-2xl"
      />

      <motion.div
        style={{ x: sceneX, y: sceneY, rotateX: tiltX, rotateY: tiltY }}
        initial={reduce ? false : { opacity: 0, scale: 0.97 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 1.1, ease }}
        className="relative"
      >
        <Image
          src={heroImg}
          alt={alt}
          preload
          sizes="(min-width: 1280px) 58vw, (min-width: 768px) 88vw, 100vw"
          className="mask-fade-left h-auto w-full select-none"
          draggable={false}
        />
      </motion.div>

      {/* sun + hearts (mid layer) */}
      <motion.div aria-hidden="true" style={{ x: midX, y: midY }} className="pointer-events-none absolute inset-0">
        <div className="absolute left-[64%] top-[7%] size-[6.5cqw] rounded-full bg-sun/90 blur-[1px] animate-float-slow" />
        <HeartOutline className="absolute left-[74%] top-[5%] w-[2.6cqw] text-coral animate-float" />
        <HeartOutline className="absolute left-[57.5%] top-[37%] w-[2.2cqw] text-coral/80 animate-float-slow [animation-delay:-3s]" />
        <Sparkle className="absolute left-[50%] top-[12%] w-[1.6cqw] text-coral/70 animate-float [animation-delay:-2s]" />
      </motion.div>

      {/* affirmation note — real text, so it translates and reads aloud */}
      <motion.div
        style={{ x: midX, y: noteScroll }}
        className="absolute left-[59%] top-[15%] w-[30cqw] rotate-[-7deg]"
      >
        <p lang={lang} className="font-hand text-[3.15cqw] leading-[1.28] text-teal [text-shadow:0_1px_0_rgb(255_255_255/0.6)]">
          {notes.map((line, i) => (
            <motion.span
              key={line}
              className="block"
              initial={reduce ? false : { opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.6, delay: 0.6 + i * 0.25, ease }}
            >
              {line}
            </motion.span>
          ))}
        </p>
        <motion.div
          aria-hidden="true"
          initial={reduce ? false : { clipPath: "inset(0 100% 0 0)" }}
          animate={{ clipPath: "inset(0 0% 0 0)" }}
          transition={{ duration: 0.9, delay: 1.5, ease }}
        >
          <Swash className="mt-[0.6cqw] h-[1.8cqw] w-[17cqw] text-coral" />
        </motion.div>
      </motion.div>

      {/* foreground leaves + particles (near layer) */}
      <motion.div aria-hidden="true" style={{ x: nearX, y: nearY }} className="pointer-events-none absolute inset-0">
        <Leaf className="absolute left-[4%] top-[14%] w-[2.4cqw] text-teal/35 animate-sway" />
        <Leaf className="absolute left-[95%] top-[18%] w-[2cqw] text-teal/35 animate-sway [animation-delay:-4s]" />
        <Leaf className="absolute left-[40%] top-[4%] w-[1.6cqw] rotate-45 text-teal/35 animate-float-slow" />
        {particles.map((p, i) => (
          <span
            key={i}
            className="absolute rounded-full animate-drift"
            style={{ left: p.left, top: p.top, width: p.size, height: p.size, background: p.color, animationDelay: `${p.delay}s` }}
          />
        ))}
      </motion.div>
    </div>
  );
}
