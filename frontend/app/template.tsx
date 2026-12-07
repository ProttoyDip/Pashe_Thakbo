"use client";

import { motion } from "motion/react";
import type { ReactNode } from "react";
import { useIsCrisisScreen } from "@/hooks/useIsCrisisScreen";

/** Soft page-enter transition. Crisis screens appear instantly. */
export default function Template({ children }: { children: ReactNode }) {
  const crisis = useIsCrisisScreen();
  if (crisis) return <>{children}</>;
  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}>
      {children}
    </motion.div>
  );
}
