/** Pure rules of the site's scroll reveal (lib/reveal.tsx) and word-by-word headings (components/animations). */

/** The reveal cap: no entrance runs or waits longer than this. */
export const REVEAL_MAX_S = 0.3;

/**
 * Whether an element may start hidden and reveal on scroll. Only when it is still below the fold: on screen, close to
 * it, or already scrolled past (above the viewport) it stays shown, with no hidden state at all.
 */
export function hideUntilSeen(top: number, bottom: number, viewportHeight: number): boolean {
  return bottom > 0 && top >= viewportHeight * 1.2;
}

/** A heading's `delay` prop, in ms, as motion's delayChildren in seconds, capped like every reveal. */
export function headingDelay(ms: number): number {
  return Math.min(Math.max(ms, 0) / 1000, REVEAL_MAX_S);
}
