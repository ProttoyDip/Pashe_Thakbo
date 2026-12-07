"use client";

import { MotionConfig } from "motion/react";
import type { ReactNode } from "react";
import { LocaleProvider } from "@/lib/i18n/LocaleProvider";

export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <LocaleProvider>
      {/* "user": every Motion animation respects prefers-reduced-motion */}
      <MotionConfig reducedMotion="user">{children}</MotionConfig>
    </LocaleProvider>
  );
}
