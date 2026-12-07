/**
 * Scroll helpers using the browser's own scrolling (no smooth-scroll library).
 * Section jumps keep a small offset so headings aren't hidden under the sticky header.
 */

const HEADER_OFFSET = 110;

/** Kept for compatibility; there is no smooth-scroll instance any more. */
export function setLenis() {}

/** Move to a section (selector/element) or a y position. Instant for reduced-motion users. */
export function smoothScrollTo(target: number | string | HTMLElement, opts: { immediate?: boolean } = {}) {
  const reduce = opts.immediate || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const behavior: ScrollBehavior = reduce ? "auto" : "smooth";
  if (typeof target === "number") {
    window.scrollTo({ top: target, behavior });
    return;
  }
  const el = typeof target === "string" ? document.querySelector<HTMLElement>(target) : target;
  if (!el) return;
  const top = el.getBoundingClientRect().top + window.scrollY - HEADER_OFFSET;
  window.scrollTo({ top: Math.max(0, top), behavior });
}

/** Freeze page scrolling (e.g. while a dialog is open). */
export function lockScroll(lock: boolean) {
  document.documentElement.style.overflow = lock ? "hidden" : "";
}
