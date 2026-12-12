import { wipeMemory } from "@/lib/api/memory";

/** Neutral destination for quick exit. */
export const QUICK_EXIT_URL = "https://www.google.com/search?q=weather";

/**
 * Leave immediately. `location.replace` removes this page from the back stack,
 * but it cannot erase browser history — the UI says so on the emergency screen.
 */
export function quickExit() {
  wipeMemory();
  try {
    sessionStorage.clear();
  } catch {
    /* storage may be blocked; leaving matters more */
  }
  document.title = "Google";
  window.location.replace(QUICK_EXIT_URL);
}
