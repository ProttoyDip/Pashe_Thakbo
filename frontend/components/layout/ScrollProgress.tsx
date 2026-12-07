"use client";

import { motion, useScroll, useSpring } from "motion/react";
import { useIsCrisisScreen } from "@/hooks/useIsCrisisScreen";

/** Thin teal-to-coral bar under the header that fills as you read. Hidden on crisis screens. */
export function ScrollProgress() {
  const crisis = useIsCrisisScreen();
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 140, damping: 28, mass: 0.4 });
  if (crisis) return null;
  return (
    <motion.div
      aria-hidden="true"
      style={{ scaleX }}
      className="absolute inset-x-0 bottom-0 h-[3px] origin-left bg-[linear-gradient(90deg,#176f65,#64736e_45%,#f7e5ae_75%,#f28e76)]"
    />
  );
}
