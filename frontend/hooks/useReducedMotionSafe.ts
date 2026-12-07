"use client";

import { useReducedMotion } from "motion/react";
import { useSyncExternalStore } from "react";

const noop = () => () => {};

/**
 * `useReducedMotion` is null on the server but true/false in the browser, so branching
 * markup on it causes hydration mismatches. This returns false for the server render and
 * the first client render, then the real preference. CSS still stops decorative animation
 * immediately via `prefers-reduced-motion` in globals.css.
 */
export function useReducedMotionSafe(): boolean {
  const reduce = useReducedMotion();
  const hydrated = useSyncExternalStore(noop, () => true, () => false);
  return hydrated ? !!reduce : false;
}
