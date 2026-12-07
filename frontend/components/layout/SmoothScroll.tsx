"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

/**
 * Page scrolling is plain native scrolling — no smooth-scroll library, no glide after the wheel
 * stops. This only makes sure each new page starts at the top.
 */
export function SmoothScroll() {
  const pathname = usePathname();
  useEffect(() => {
    if (!window.location.hash) window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}
