"use client";

import { AnimatePresence, useInView } from "motion/react";
import { motion } from "@/lib/reveal";
import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { useReducedMotionSafe } from "@/hooks/useReducedMotionSafe";
import type { HelpPath } from "@/lib/helpPath";
import { scenes, type SceneKey } from "@/lib/scenes";
import { StepPreview } from "./previews/Previews";

const DRAW_S = 1.2; // river drawing duration (seconds)

/** One of the user's scene illustrations for each step. */
const stepScenes: SceneKey[] = ["banyanBench", "teaStall", "campusWalk", "library", "campusGate"];

type Pt = { x: number; y: number };

/** Catmull-Rom spline through the points, returned as a cubic-Bézier SVG path. */
function smoothPath(pts: Pt[]) {
  if (pts.length < 2) return "";
  let d = `M${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] ?? pts[i];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[i + 2] ?? p2;
    const c1 = { x: p1.x + (p2.x - p0.x) / 6, y: p1.y + (p2.y - p0.y) / 6 };
    const c2 = { x: p2.x - (p3.x - p1.x) / 6, y: p2.y - (p3.y - p1.y) / 6 };
    d += ` C${c1.x.toFixed(1)} ${c1.y.toFixed(1)} ${c2.x.toFixed(1)} ${c2.y.toFixed(1)} ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }
  return d;
}

/** Adds gentle meanders between the anchors so the river looks hand-drawn, not ruled. */
function meander(anchors: Pt[], snake: boolean, width: number): { pts: Pt[]; anchorIdx: number[] } {
  const pts: Pt[] = [];
  const anchorIdx: number[] = [];
  anchors.forEach((a, i) => {
    anchorIdx.push(pts.length);
    pts.push(a);
    const b = anchors[i + 1];
    if (!b) return;
    const sameRow = Math.abs(a.y - b.y) < 40;
    if (snake && sameRow) {
      pts.push({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 + (i % 2 ? -26 : 26) });
    } else if (snake && b.x > a.x - 40 && b.x < a.x + 40) {
      // row change on the right: swing out beyond the cards' edge (never behind a card) and back
      pts.push({ x: width + 26, y: a.y + (b.y - a.y) * 0.25 });
      pts.push({ x: width + 26, y: a.y + (b.y - a.y) * 0.75 });
    } else {
      pts.push({ x: (a.x + b.x) / 2 + (i % 2 ? -14 : 14), y: (a.y + b.y) / 2 });
    }
  });
  return { pts, anchorIdx };
}

function cumulative(pts: Pt[]) {
  const acc = [0];
  for (let i = 1; i < pts.length; i++) acc.push(acc[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y));
  return acc;
}

/** Grid placement: desktop snakes 1→2→3 on row one, then 4→5→ghat back along row two. */
const place = [
  "lg:col-start-1 lg:row-start-1",
  "lg:col-start-2 lg:row-start-1",
  "lg:col-start-3 lg:row-start-1",
  "lg:col-start-3 lg:row-start-2",
  "lg:col-start-2 lg:row-start-2",
];

/** Option C: the river ends with the family picture — loved ones beside you. */
function Ghat({ label, reassure, alt }: { label: string; reassure: string; alt: string }) {
  return (
    <li className="relative pl-12 sm:pl-16 lg:col-start-1 lg:row-start-2 lg:self-center lg:pl-0" aria-label={label}>
      <div className="relative mx-auto flex w-full max-w-75 flex-col items-center">
        <div className="relative mt-2 size-32 sm:mt-4 sm:size-44 lg:size-52">
          {/* the pool the river flows into */}
          <span aria-hidden="true" className="absolute -bottom-5 left-1/2 h-10 w-48 -translate-x-1/2 sm:-bottom-6 sm:h-14 sm:w-72 rounded-[50%] bg-mint" />
          <span aria-hidden="true" className="absolute -bottom-3 left-1/2 h-6 w-36 -translate-x-1/2 sm:-bottom-4 sm:h-8 sm:w-52 rounded-[50%] bg-sage" />
          <span data-river-end className="absolute -bottom-3 left-1/2 size-px" aria-hidden="true" />
          {/* slowly turning dashed ring */}
          <span aria-hidden="true" className="absolute -inset-3 animate-[spin_40s_linear_infinite] rounded-full border-2 border-dashed border-teal/30" />
          <div className="relative size-full overflow-hidden rounded-full border-[6px] border-white bg-peach shadow-[0_22px_44px_-22px_rgb(23_63_60/0.6)]">
            <Image src={scenes.family} alt={alt} sizes="208px" className="size-full object-cover" />
          </div>
          <svg viewBox="0 0 24 22" className="absolute right-2 top-0 w-6 animate-float text-coral" aria-hidden="true">
            <path d="M12 21C10.5 19.4 2 14.4 2 7.9 2 4.6 4.5 2 7.6 2c1.9 0 3.5 1 4.4 2.5C12.9 3 14.5 2 16.4 2 19.5 2 22 4.6 22 7.9 22 14.4 13.5 19.4 12 21Z" fill="currentColor" />
          </svg>
          {/* Bondhu's badge */}
          <span aria-hidden="true" className="absolute -left-1 bottom-1 grid size-10 place-items-center sm:bottom-2 sm:size-12 rounded-full bg-teal-dark shadow-[0_0_0_3px_#fff] animate-float [animation-duration:5s]">
            <span className="flex gap-1.5">
              <span className="h-3 w-2 rounded-full bg-white" />
              <span className="h-3 w-2 rounded-full bg-white" />
            </span>
            <span className="absolute bottom-2.5 h-1.5 w-3 rounded-b-full border-2 border-t-0 border-white" />
          </span>
        </div>
        <p className="mt-7 text-center text-[13px] font-bold text-heading sm:mt-9 sm:text-[14px]">{label}</p>
        <p className="mx-auto mt-1.5 w-fit rounded-full border border-coral/30 bg-peach px-3 py-1 text-center text-[13.5px] sm:mt-2 sm:px-4 sm:py-1.5 sm:text-[15px] font-bold text-teal-dark">
          {reassure}
        </p>
      </div>
    </li>
  );
}

export function RiverJourney({ path }: { path: HelpPath }) {
  const t = useTranslations("howTo");
  const locale = useLocale();
  const reduce = useReducedMotionSafe();
  const wrapRef = useRef<HTMLDivElement>(null);
  const inView = useInView(wrapRef, { once: true, margin: "0px 0px -120px 0px" });

  const [geo, setGeo] = useState<{ d: string; w: number; h: number; nodeAt: number[] } | null>(null);
  // "static": fully drawn (server, no JS, reduced motion) · "armed": waiting · "drawn": animated in
  const [phase, setPhase] = useState<"static" | "armed" | "drawn">("static");

  const steps = t.raw(`journeys.${path}.steps`) as { title: string; body: string }[];
  const num = new Intl.NumberFormat(locale === "bn" ? "bn-BD" : "en");

  const measure = useCallback(() => {
    const wrap = wrapRef.current;
    if (!wrap) return;
    const box = wrap.getBoundingClientRect();
    const centre = (el: Element) => {
      const r = el.getBoundingClientRect();
      return { x: r.left + r.width / 2 - box.left, y: r.top + r.height / 2 - box.top };
    };
    const nodes = [...wrap.querySelectorAll("[data-river-node]")].map(centre);
    const end = wrap.querySelector("[data-river-end]");
    if (nodes.length < 5 || !end) return;
    const anchors = [...nodes, centre(end)];
    const snake = Math.abs(nodes[0].y - nodes[1].y) < 40; // desktop two-row layout
    const { pts, anchorIdx } = meander(anchors, snake, box.width);
    const acc = cumulative(pts);
    const total = acc[acc.length - 1] || 1;
    setGeo({ d: smoothPath(pts), w: box.width, h: box.height, nodeAt: anchorIdx.slice(0, 5).map((i) => acc[i] / total) });
  }, []);

  useLayoutEffect(() => {
    measure();
    const ro = new ResizeObserver(measure);
    if (wrapRef.current) ro.observe(wrapRef.current);
    document.fonts?.ready.then(measure).catch(() => {});
    return () => ro.disconnect();
  }, [measure, path]);

  // arm once on the client (unless reduced motion), then draw once when visible — never replay
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- client-only animation phase after hydration
    setPhase((p) => (reduce ? "static" : p === "static" ? (inView ? "drawn" : "armed") : p));
  }, [reduce, inView]);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- start the one-time draw when it scrolls in
    if (inView) setPhase((p) => (p === "armed" ? "drawn" : p));
  }, [inView]);

  const isFilled = phase !== "armed";
  const fillDelay = (i: number) => (phase === "drawn" && geo ? geo.nodeAt[i] * DRAW_S : 0);

  const ts = useTranslations("scenes");
  const flowing = geo && phase !== "armed" && !reduce;

  return (
    <div ref={wrapRef} className="relative">
      {/* the river (decorative; the ordered list carries the meaning) */}
      {geo && (
        <svg className="pointer-events-none absolute inset-0 overflow-visible" width={geo.w} height={geo.h} aria-hidden="true">
          <path d={geo.d} fill="none" stroke="#dcece5" strokeWidth="34" strokeLinecap="round" strokeLinejoin="round" />
          <path d={geo.d} fill="none" stroke="#ffffff" strokeOpacity=".55" strokeWidth="16" strokeLinecap="round" strokeLinejoin="round" />
          <motion.path
            d={geo.d}
            fill="none"
            stroke="#176f65"
            strokeWidth="3.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            initial={false}
            animate={{ pathLength: phase === "armed" ? 0 : 1 }}
            transition={phase === "drawn" ? { duration: DRAW_S, ease: "easeInOut" } : { duration: 0 }}
          />
          {/* gentle ripples flowing downstream */}
          {flowing && (
            <path
              d={geo.d}
              fill="none"
              stroke="#ffffff"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeDasharray="3 14"
              className="animate-dash-flow opacity-90 [animation-delay:1.3s]"
            />
          )}
        </svg>
      )}

      {/* a little paper boat sailing the whole route (after the river has drawn) */}
      {flowing && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute left-0 top-0 z-10 animate-[sail_22s_linear_infinite] [animation-delay:1.4s]"
          style={{ offsetPath: `path("${geo.d}")`, offsetRotate: "0deg", offsetDistance: "0%" }}
        >
          <svg viewBox="0 0 40 28" className="-mt-5 w-9 -translate-x-1/2 drop-shadow-[0_3px_3px_rgb(22_75_73/0.25)]">
            <path d="M4 16h32l-6 9H10Z" fill="#f28e76" />
            <path d="M20 2v14H8Z" fill="#ffffff" />
            <path d="M21 5v11h10Z" fill="#fcede5" />
            <path d="M20 2v14" stroke="#164b49" strokeWidth="1.5" />
          </svg>
        </span>
      )}

      <ol className="relative grid gap-y-5 sm:gap-y-8 lg:auto-rows-fr lg:grid-cols-3 lg:gap-x-8 lg:gap-y-12">
        {steps.map((s, i) => (
          <motion.li
            key={i}
            className={`relative flex flex-col pl-12 sm:pl-16 lg:pl-0 ${place[i]}`}
            initial={{ opacity: 0, y: 26 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "0px 0px -60px 0px" }}
            transition={{ duration: 0.6, delay: 0.1 + i * 0.1, ease: [0.22, 1, 0.36, 1] }}
          >
            {/* step circle — sits on the river */}
            <motion.span
              data-river-node
              aria-hidden="true"
              className="absolute left-0 top-0 z-10 grid size-10 place-items-center rounded-full border-[3px] text-[15px] font-bold sm:size-12 sm:text-[17px] lg:static lg:mx-auto lg:size-14 lg:shrink-0 lg:text-[19px]"
              initial={false}
              animate={
                isFilled
                  ? { backgroundColor: "#176f65", color: "#ffffff", borderColor: "#ffffff", scale: [1, 1.15, 1] }
                  : { backgroundColor: "#ffffff", color: "#176f65", borderColor: "#176f65", scale: 1 }
              }
              transition={{ duration: phase === "drawn" ? 0.45 : 0, delay: fillDelay(i) }}
              style={{ boxShadow: "0 8px 18px -8px rgb(23 111 101 / 0.6)" }}
            >
              {num.format(i + 1)}
            </motion.span>

            {/* the step card — every card the same size */}
            <div className="group flex flex-1 flex-col overflow-hidden rounded-2xl border border-line bg-white shadow-soft transition-[transform,box-shadow] duration-300 hover:-translate-y-1 hover:shadow-lift sm:rounded-3xl lg:mt-3">
              <div className="relative overflow-hidden">
                <Image
                  src={scenes[stepScenes[i]]}
                  alt={ts(`${stepScenes[i]}.alt`)}
                  sizes="(min-width: 1024px) 360px, 90vw"
                  className="aspect-2/1 w-full object-cover object-[50%_28%] sm:aspect-5/2 lg:aspect-16/10 transition-transform duration-700 group-hover:scale-[1.05]"
                />
                <span aria-hidden="true" className="absolute inset-0 bg-[linear-gradient(180deg,transparent_45%,rgb(22_75_73/0.55))]" />
                <span className="absolute bottom-2.5 left-3 rounded-full bg-white/95 px-2.5 py-0.5 text-[12px] font-bold text-teal shadow-soft">
                  <span className="sr-only">{t("stepWord", { n: i + 1 })}</span>
                  <span aria-hidden="true">{t("stepWord", { n: num.format(i + 1) })}</span>
                </span>
              </div>
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={path}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: reduce ? 0 : 0.15 }}
                  className="flex flex-1 flex-col p-3 sm:p-4"
                >
                  <h3 className="text-[15.5px] font-bold leading-snug text-heading sm:text-[17px]">{s.title}</h3>
                  <p className="mt-1 text-[13.5px] leading-relaxed text-ink/85 sm:text-[14.5px]">{s.body}</p>
                  <div className="flex flex-col pt-3 lg:flex-1 lg:*:flex-1">
                    <StepPreview index={i} path={path} />
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>
          </motion.li>
        ))}
        <Ghat label={t("ghat")} reassure={t(`journeys.${path}.reassure`)} alt={ts("family.alt")} />
      </ol>
    </div>
  );
}
