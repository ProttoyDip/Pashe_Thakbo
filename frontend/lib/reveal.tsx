"use client";

import { motion as m } from "motion/react";
import { createElement, useEffect, useRef, useState, type ComponentType, type Ref } from "react";
import { useReducedMotionSafe } from "@/hooks/useReducedMotionSafe";
import { hideUntilSeen, REVEAL_MAX_S } from "./motion/rules.ts";

/**
 * Site-wide scroll reveal. Import `motion` from here instead of "motion/react" in files that use `whileInView`.
 *
 * Rules (UI review item 3): content is never invisible.
 * - The server HTML and the first client render show the final state; the hidden state is applied only after
 *   JS runs, and only to elements that are still below the fold.
 * - Reveal once, through an IntersectionObserver with rootMargin "0px 0px 20% 0px" (fires before it is on screen).
 * - Opacity/translate only (blur is stripped), at most 300 ms; prefers-reduced-motion -> no animation.
 * - The trigger is fixed (the rule above), so there is no `viewport` prop: passing one is a type error rather than
 *   an option that is silently ignored.
 * Elements without `whileInView` pass straight through to motion.
 */

export const REVEAL_MARGIN = "0px 0px 20% 0px";
const MAX = REVEAL_MAX_S;

type Target = string | Record<string, unknown> | undefined | false;

/** Drop any blur/filter from a motion target object. */
function clean(t: Target): Target {
  if (!t || typeof t === "string") return t;
  const { filter: _f, ...rest } = t;
  void _f;
  return rest;
}

function cap(t: unknown): Record<string, unknown> {
  const tr = (t && typeof t === "object" ? t : {}) as Record<string, unknown>;
  const n = (v: unknown, d: number) => (typeof v === "number" ? v : d);
  return { ...tr, duration: Math.min(n(tr.duration, MAX), MAX), delay: Math.min(n(tr.delay, 0), MAX) };
}

type Props = Record<string, unknown> & { whileInView?: Target; initial?: Target; transition?: unknown; ref?: Ref<Element> };

function makeReveal(Comp: ComponentType<Record<string, unknown>>) {
  function Reveal({ whileInView, initial, transition, ref, ...rest }: Props) {
    const reduce = useReducedMotionSafe();
    const node = useRef<Element | null>(null);
    const [state, setState] = useState<"shown" | "hidden" | "revealed">("shown");
    const animates = !reduce && initial !== false && initial !== undefined;

    useEffect(() => {
      const el = node.current;
      if (!animates || !el || typeof IntersectionObserver === "undefined") return;
      const r = el.getBoundingClientRect();
      // On screen, close to it, or already scrolled past: leave it visible, no flash and no hidden state.
      if (!hideUntilSeen(r.top, r.bottom, window.innerHeight)) return;
      let io: IntersectionObserver | null = null;
      const raf = requestAnimationFrame(() => {
        setState("hidden");
        io = new IntersectionObserver(
          (es) => {
            if (es.some((e) => e.isIntersecting)) {
              setState("revealed");
              io?.disconnect();
            }
          },
          { rootMargin: REVEAL_MARGIN },
        );
        io.observe(el);
      });
      return () => {
        cancelAnimationFrame(raf);
        io?.disconnect();
      };
    }, [animates]);

    const setRef = (el: Element | null) => {
      node.current = el;
      if (typeof ref === "function") ref(el);
      else if (ref && typeof ref === "object") (ref as { current: Element | null }).current = el;
    };

    return createElement(Comp, {
      ...rest,
      ref: setRef,
      initial: false,
      animate: state === "hidden" ? clean(initial) : clean(whileInView),
      transition: state === "revealed" ? cap(transition) : { duration: 0 },
    });
  }
  return Reveal;
}

const cache = new Map<string, ComponentType<Props>>();

function wrap(tag: string): ComponentType<Props> {
  const base = (m as unknown as Record<string, ComponentType<Record<string, unknown>>>)[tag];
  const reveal = makeReveal(base);
  const Either = (p: Props) => (p.whileInView === undefined ? createElement(base, p) : createElement(reveal, p));
  Either.displayName = `reveal.${tag}`;
  return Either;
}

/** motion's tag components without `viewport` (the reveal trigger is fixed; see the header). */
type NoViewport = { [K in keyof typeof m]: (typeof m)[K] extends ComponentType<infer P> ? ComponentType<P & { viewport?: never }> : (typeof m)[K] };

/** Drop-in for `motion` from "motion/react" (tags only: motion.div, motion.li, motion.h2 ...). */
export const motion = new Proxy(m, {
  get(target, key, recv) {
    if (typeof key !== "string" || key === "create") return Reflect.get(target, key, recv);
    let c = cache.get(key);
    if (!c) cache.set(key, (c = wrap(key)));
    return c;
  },
}) as unknown as NoViewport;
