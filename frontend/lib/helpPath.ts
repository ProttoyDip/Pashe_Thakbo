"use client";

import { useCallback, useEffect, useState } from "react";

export const helpPaths = ["survivor", "family"] as const;
export type HelpPath = (typeof helpPaths)[number];

const KEY = "pt-help-path";

export function isHelpPath(v: unknown): v is HelpPath {
  return typeof v === "string" && (helpPaths as readonly string[]).includes(v);
}

/** Href for the start route with the chosen journey preselected. */
export const startHref = (path: HelpPath) => `/start?path=${path}`;

/**
 * The selected journey, remembered for this tab only (sessionStorage — gone when the tab
 * closes). Renders "survivor" on the server and restores the saved choice after hydration.
 */
export function useHelpPath(initial?: HelpPath) {
  const [path, setPathState] = useState<HelpPath>(initial ?? "survivor");

  useEffect(() => {
    try {
      const fromUrl = new URLSearchParams(window.location.search).get("path");
      const saved = isHelpPath(fromUrl) ? fromUrl : sessionStorage.getItem(KEY);
      // eslint-disable-next-line react-hooks/set-state-in-effect -- restoring a browser-only preference after hydration
      if (isHelpPath(saved)) setPathState(saved);
    } catch {
      /* storage blocked — keep the default */
    }
  }, []);

  const setPath = useCallback((p: HelpPath) => {
    setPathState(p);
    try {
      sessionStorage.setItem(KEY, p);
    } catch {
      /* ignore */
    }
  }, []);

  return [path, setPath] as const;
}
